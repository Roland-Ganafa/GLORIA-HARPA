'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { OrderStatus, PaymentMethod, PaymentStatus, ProductStatus, Role, ScentFamily, StockReason, Strength, VariantKind } from '@prisma/client'
import { db } from '@/lib/db'
import { AppError } from '@/lib/errors'
import { audit } from '@/lib/audit'
import { ADMIN_COOKIE, cookieOptions, signSession } from '@/lib/auth/session'
import { generateAccessCode, hashPassword, verifyPassword } from '@/lib/auth/password'
import { rateLimit, resetRateLimit } from '@/lib/rate-limit'
import { normalizeUgPhone } from '@/lib/phone'
import { parseUgx } from '@/lib/pricing'
import { getSetting, setSetting } from '@/lib/settings'
import { storeProductImage } from '@/lib/storage'
import { adjustStock, setStockCount } from '@/lib/stock'
import { createOrder } from '@/lib/orders/create'
import { setDeliveryFee, updateOrderStatus } from '@/lib/orders/status'
import { recordManualPayment, startPayment } from '@/lib/payments/service'
import { notifyOrder, statusTemplate } from '@/lib/notifications/service'
import { runYoPlugSync } from '@/lib/yoplug/sync'
import { adminAction, bool, int, ip, optStr, str, type ActionState } from './action-utils'

const refreshStore = () => revalidatePath('/', 'layout')

// ───────────────────────── Auth ─────────────────────────

export async function loginAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, 'email').toLowerCase()
  const password = str(fd, 'password')
  const key = `admin-login:${ip()}:${email}`
  const limit = rateLimit(key, 5, 15 * 60 * 1000)
  if (!limit.ok) return { error: `Too many attempts. Try again in ${Math.ceil(limit.retryAfterSec / 60)} minutes.` }
  const user = email ? await db.user.findUnique({ where: { email } }) : null
  // Always run bcrypt so response time doesn't reveal whether the email exists.
  const valid = await verifyPassword(password, user?.passwordHash ?? '$2a$12$0mICJJHrk70KfIwO4n295.0GnrelyC7kQWOUwA4.SLd7LReKoFcfq')
  if (!user || !user.isActive || !valid) {
    await audit(null, 'auth.login_failed', 'user', null, { email }, ip())
    return { error: 'Email or password is not right.' }
  }
  resetRateLimit(key)
  const { token, maxAge } = await signSession({ sub: user.id, kind: 'admin', v: user.sessionVersion })
  cookies().set(ADMIN_COOKIE, token, cookieOptions(maxAge))
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
  await audit(user.id, 'auth.login', 'user', user.id, undefined, ip())
  redirect('/admin')
}

export async function logoutAction() {
  cookies().delete(ADMIN_COOKIE)
  redirect('/admin/login')
}

export const changePasswordAction = adminAction('dashboard.view', async (user, fd) => {
  const current = str(fd, 'current')
  const next = str(fd, 'next')
  if (next.length < 10) throw new AppError('WEAK', 'Use at least 10 characters for your new password.')
  const u = await db.user.findUniqueOrThrow({ where: { id: user.id } })
  if (!(await verifyPassword(current, u.passwordHash))) throw new AppError('WRONG', 'Your current password is not right.')
  const updated = await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next), sessionVersion: { increment: 1 } },
  })
  const { token, maxAge } = await signSession({ sub: user.id, kind: 'admin', v: updated.sessionVersion })
  cookies().set(ADMIN_COOKIE, token, cookieOptions(maxAge))
  await audit(user.id, 'auth.password_changed', 'user', user.id)
  return { message: 'Password changed. Other devices have been signed out.' }
})

// ───────────────────────── Products ─────────────────────────

const families = ['SWEET', 'FRESH', 'FLORAL', 'WARM_SPICY'] as const
const listOf = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 12)

const productSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug: lowercase letters, numbers and dashes only'),
  collectionId: z.string().min(1, 'Choose a collection'),
  status: z.enum(['DRAFT', 'COMING_SOON', 'LIVE']),
})

function productData(fd: FormData) {
  const base = productSchema.parse({
    name: str(fd, 'name'),
    slug: str(fd, 'slug'),
    collectionId: str(fd, 'collectionId'),
    status: str(fd, 'status') || 'DRAFT',
  })
  const fam = str(fd, 'scentFamily')
  const strength = str(fd, 'strength')
  return {
    ...base,
    status: base.status as ProductStatus,
    featured: bool(fd, 'featured'),
    badge: optStr(fd, 'badge'),
    description: optStr(fd, 'description'),
    moodLine: optStr(fd, 'moodLine'),
    scentFamily: (families as readonly string[]).includes(fam) ? (fam as ScentFamily) : null,
    scentFamilyLabel: optStr(fd, 'scentFamilyLabel'),
    quizFamilies: fd.getAll('quizFamilies').map(String).filter((f) => (families as readonly string[]).includes(f)) as ScentFamily[],
    notes: optStr(fd, 'notes'),
    notesConfirmed: bool(fd, 'notesConfirmed'),
    strength: ['SOFT', 'BALANCED', 'BOLD'].includes(strength) ? (strength as Strength) : null,
    madeFor: optStr(fd, 'madeFor'),
    occasionTags: listOf(str(fd, 'occasionTags')),
    vibeTags: listOf(str(fd, 'vibeTags')).map((t) => t.toLowerCase()),
    videoUrl: optStr(fd, 'videoUrl'),
    videoCaptionsUrl: optStr(fd, 'videoCaptionsUrl'),
    videoPosterUrl: optStr(fd, 'videoPosterUrl'),
    sortOrder: int(fd, 'sortOrder', 0),
    yoPlugListed: bool(fd, 'yoPlugListed'),
  }
}

function checkUrls(d: { videoUrl: string | null; videoCaptionsUrl: string | null; videoPosterUrl: string | null }) {
  for (const u of [d.videoUrl, d.videoCaptionsUrl, d.videoPosterUrl]) {
    if (u && !/^(https:\/\/|\/)/.test(u)) throw new AppError('URL', 'Video links must start with https:// or /')
  }
}

export const createProductAction = adminAction('products.manage', async (user, fd) => {
  const data = productData(fd)
  checkUrls(data)
  if (data.status === 'LIVE') throw new AppError('NO_SIZES', 'Add at least one size with a price before going live. Save as Draft first.')
  const p = await db.product.create({ data })
  await audit(user.id, 'product.create', 'product', p.id, { name: p.name })
  refreshStore()
  redirect(`/admin/products/${p.id}?created=1`)
})

// ───────────────────────── Collections ─────────────────────────

/** "Hand Bags & Purses" -> "hand-bags-purses" */
function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

export const saveCollectionAction = adminAction('products.manage', async (user, fd) => {
  const id = optStr(fd, 'id')
  const name = str(fd, 'name')
  if (name.length < 2 || name.length > 40) throw new AppError('NAME', 'Give the collection a name (2–40 characters).')
  const slug = str(fd, 'slug') || slugify(name)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 2) {
    throw new AppError('SLUG', 'Web address: lowercase letters, numbers and dashes only (e.g. handbags).')
  }
  const clash = await db.collection.findUnique({ where: { slug } })
  if (clash && clash.id !== id) throw new AppError('SLUG_TAKEN', `"${slug}" is already used by the ${clash.name} collection.`)
  const isActive = bool(fd, 'isActive')
  if (id && !isActive) {
    const onSale = await db.product.count({ where: { collectionId: id, status: { in: ['LIVE', 'COMING_SOON'] } } })
    if (onSale) throw new AppError('HAS_PRODUCTS', `Move or set to Draft the ${onSale} product${onSale > 1 ? 's' : ''} in this collection before hiding it.`)
  }
  const data = {
    name,
    slug,
    eyebrow: optStr(fd, 'eyebrow'),
    tagline: optStr(fd, 'tagline'),
    description: optStr(fd, 'description'),
    sortOrder: int(fd, 'sortOrder', 0),
    isActive,
  }
  if (id) {
    await db.collection.update({ where: { id }, data })
    await audit(user.id, 'collection.update', 'collection', id, { name, slug, isActive })
  } else {
    const c = await db.collection.create({ data })
    await audit(user.id, 'collection.create', 'collection', c.id, { name, slug })
  }
  refreshStore()
  return { message: id ? 'Collection saved.' : `Collection "${name}" created. Add products to it from Products → Add product.` }
})

export const updateProductAction = adminAction('products.manage', async (user, fd) => {
  const id = str(fd, 'id')
  const data = productData(fd)
  checkUrls(data)
  if (data.status === 'LIVE') {
    const sellable = await db.productVariant.count({ where: { productId: id, isActive: true, priceUgx: { not: null } } })
    if (!sellable) throw new AppError('NO_SIZES', 'Add at least one active size with a price before going live.')
  }
  await db.product.update({ where: { id }, data })
  await audit(user.id, 'product.update', 'product', id, { status: data.status })
  refreshStore()
  return { message: 'Product saved.' }
})

const kinds = ['MINI', 'FULL', 'GIFT_BOX', 'BODY_MIST', 'OTHER'] as const

export const saveVariantAction = adminAction('products.manage', async (user, fd) => {
  const id = optStr(fd, 'variantId')
  const productId = str(fd, 'productId')
  const kind = str(fd, 'kind')
  if (!(kinds as readonly string[]).includes(kind)) throw new AppError('KIND', 'Choose a size type.')
  const label = str(fd, 'label')
  if (label.length < 2) throw new AppError('LABEL', 'Give the size a label, e.g. "Full bottle".')
  const sku = str(fd, 'sku').toUpperCase()
  if (!/^[A-Z0-9-]{3,40}$/.test(sku)) throw new AppError('SKU', 'SKU: 3–40 letters, numbers or dashes.')
  const sizeMlRaw = str(fd, 'sizeMl')
  const sizeMl = sizeMlRaw ? int(fd, 'sizeMl') : null
  if (sizeMl !== null && (sizeMl <= 0 || sizeMl > 1000)) throw new AppError('SIZE', 'Size must be between 1 and 1000 ml.')

  let priceUgx: number | null, costUgx: number | null, packagingCostUgx: number | null, wholesalePriceUgx: number | null
  try {
    priceUgx = parseUgx(fd.get('priceUgx'))
    costUgx = parseUgx(fd.get('costUgx'))
    packagingCostUgx = parseUgx(fd.get('packagingCostUgx'))
    wholesalePriceUgx = parseUgx(fd.get('wholesalePriceUgx'))
  } catch (e) {
    throw new AppError('AMOUNT', e instanceof Error ? e.message : 'Check the amounts.')
  }
  const reorderLevel = str(fd, 'reorderLevel') === '' ? (await getSetting('stock')).defaultReorderLevel : int(fd, 'reorderLevel')
  if (reorderLevel < 0) throw new AppError('REORDER', 'Reorder level cannot be negative.')

  const data = {
    kind: kind as VariantKind,
    label,
    sku,
    sizeMl,
    sizeConfirmed: bool(fd, 'sizeConfirmed'),
    priceUgx,
    priceConfirmed: priceUgx !== null && bool(fd, 'priceConfirmed'),
    priceNote: optStr(fd, 'priceNote'),
    costUgx,
    packagingCostUgx,
    wholesalePriceUgx,
    reorderLevel,
    isActive: bool(fd, 'isActive'),
    sortOrder: int(fd, 'sortOrder', 0),
  }
  if (id) {
    await db.productVariant.update({ where: { id }, data })
    await audit(user.id, 'variant.update', 'variant', id, { priceUgx, costUgx, packagingCostUgx })
  } else {
    const v = await db.productVariant.create({ data: { ...data, productId } })
    await audit(user.id, 'variant.create', 'variant', v.id, { sku })
  }
  refreshStore()
  return { message: 'Size saved.' }
})

export const uploadImageAction = adminAction('products.manage', async (user, fd) => {
  const productId = str(fd, 'productId')
  const alt = str(fd, 'alt')
  if (alt.length < 3) throw new AppError('ALT', 'Describe the photo for screen readers (e.g. "Harpa Gold bottle on a blush background").')
  const files = fd.getAll('file').filter((f): f is File => f instanceof File && f.size > 0)
  if (!files.length) throw new AppError('NO_FILE', 'Choose a photo to upload.')
  if (files.length > 5) throw new AppError('TOO_MANY', 'Upload up to 5 photos at a time.')
  // Check the product first so a bad id never leaves stored files with no database row.
  const product = await db.product.findUnique({ where: { id: productId }, select: { id: true } })
  if (!product) throw new AppError('NOT_FOUND', 'That product no longer exists.', 404)
  const count = await db.productImage.count({ where: { productId } })
  for (const [i, file] of files.entries()) {
    const stored = await storeProductImage(file)
    await db.productImage.create({
      data: { productId, url: stored.url, width: stored.width, height: stored.height, alt, sortOrder: count + i },
    })
  }
  await audit(user.id, 'image.upload', 'product', productId, { count: files.length })
  refreshStore()
  return { message: `${files.length} photo${files.length > 1 ? 's' : ''} uploaded.` }
})

export const deleteImageAction = adminAction('products.manage', async (user, fd) => {
  const id = str(fd, 'imageId')
  const img = await db.productImage.delete({ where: { id } })
  await audit(user.id, 'image.delete', 'product', img.productId, { url: img.url })
  refreshStore()
  return { message: 'Photo removed.' }
})

// ───────────────────────── Stock ─────────────────────────

export const adjustStockAction = adminAction('stock.manage', async (user, fd) => {
  const variantId = str(fd, 'variantId')
  const mode = str(fd, 'mode')
  const note = optStr(fd, 'note') ?? undefined
  if (mode === 'count') {
    await setStockCount(variantId, int(fd, 'amount'), user.id, note)
  } else {
    const reason = (['RESTOCK', 'ADJUSTMENT', 'RETURN'].includes(str(fd, 'reason')) ? str(fd, 'reason') : 'ADJUSTMENT') as StockReason
    await adjustStock(variantId, int(fd, 'amount'), reason, user.id, note)
  }
  await audit(user.id, 'stock.adjust', 'variant', variantId, { mode, amount: str(fd, 'amount') })
  refreshStore()
  return { message: 'Stock updated.' }
})

export const setReorderLevelAction = adminAction('stock.manage', async (user, fd) => {
  const variantId = str(fd, 'variantId')
  const level = int(fd, 'reorderLevel')
  if (level < 0 || level > 10000) throw new AppError('LEVEL', 'Enter a reorder level between 0 and 10,000.')
  await db.productVariant.update({ where: { id: variantId }, data: { reorderLevel: level } })
  await audit(user.id, 'stock.reorder_level', 'variant', variantId, { level })
  return { message: 'Reorder level saved.' }
})

// ───────────────────────── Orders ─────────────────────────

const statuses = ['PENDING', 'CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED'] as const

export const updateOrderStatusAction = adminAction('orders.manage', async (user, fd) => {
  const orderId = str(fd, 'orderId')
  const to = str(fd, 'status')
  if (!(statuses as readonly string[]).includes(to)) throw new AppError('STATUS', 'Choose a status.')
  const riderPhoneRaw = optStr(fd, 'riderPhone')
  const riderPhone = riderPhoneRaw ? normalizeUgPhone(riderPhoneRaw) : null
  if (riderPhoneRaw && !riderPhone) throw new AppError('PHONE', "The rider's phone number is not a valid Ugandan mobile number.")
  await updateOrderStatus(orderId, to as OrderStatus, user.id, {
    note: optStr(fd, 'note') ?? undefined,
    riderName: fd.has('riderName') ? str(fd, 'riderName') : undefined,
    riderPhone: fd.has('riderPhone') ? riderPhone ?? '' : undefined,
  })
  await audit(user.id, 'order.status', 'order', orderId, { to })
  revalidatePath(`/admin/orders/${orderId}`)
  return { message: 'Order updated. The customer update was recorded.' }
})

export const setDeliveryFeeAction = adminAction('orders.manage', async (user, fd) => {
  const orderId = str(fd, 'orderId')
  const fee = parseUgx(fd.get('fee'))
  if (fee === null) throw new AppError('FEE', 'Enter the courier fee in UGX.')
  await setDeliveryFee(orderId, fee, user.id)
  await audit(user.id, 'order.delivery_fee', 'order', orderId, { fee })
  revalidatePath(`/admin/orders/${orderId}`)
  return { message: 'Delivery fee set. The customer can now pay the final total.' }
})

export const recordPaymentAction = adminAction('orders.manage', async (user, fd) => {
  const orderId = str(fd, 'orderId')
  const note = str(fd, 'note')
  if (note.length < 3) throw new AppError('NOTE', 'Say how the money was received (e.g. "Cash from rider", "MoMo to shop line, ref 123").')
  await recordManualPayment(orderId, user.id, note)
  await audit(user.id, 'order.payment_recorded', 'order', orderId, { note })
  await notifyOrder(orderId, 'PAYMENT_CONFIRMED')
  revalidatePath(`/admin/orders/${orderId}`)
  return { message: 'Payment recorded.' }
})

export const requestPaymentAction = adminAction('orders.manage', async (user, fd) => {
  const orderId = str(fd, 'orderId')
  const r = await startPayment(orderId)
  await audit(user.id, 'order.payment_requested', 'order', orderId)
  revalidatePath(`/admin/orders/${orderId}`)
  return { message: r.message }
})

export const resendNotificationAction = adminAction('orders.manage', async (user, fd) => {
  const orderId = str(fd, 'orderId')
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId } })
  const t = statusTemplate[order.status] ?? 'ORDER_RECEIVED'
  await notifyOrder(orderId, t)
  await audit(user.id, 'order.notify', 'order', orderId, { template: t })
  revalidatePath(`/admin/orders/${orderId}`)
  return { message: 'Customer update recorded. Check the log below for whether it was actually sent.' }
})

export const logCommunicationAction = adminAction('orders.manage', async (user, fd) => {
  const orderId = optStr(fd, 'orderId')
  const customerId = optStr(fd, 'customerId')
  const summary = str(fd, 'summary')
  if (summary.length < 3) throw new AppError('SUMMARY', 'Write a short note about the conversation.')
  const channel = ['whatsapp', 'call', 'sms', 'in_person'].includes(str(fd, 'channel')) ? str(fd, 'channel') : 'whatsapp'
  await db.communication.create({ data: { orderId, customerId, channel, summary: summary.slice(0, 1000), userId: user.id } })
  if (orderId) revalidatePath(`/admin/orders/${orderId}`)
  if (customerId) revalidatePath(`/admin/customers/${customerId}`)
  return { message: 'Note saved.' }
})

/** Log an order that came in on WhatsApp (or by phone) so stock and sales stay accurate. */
export const logWhatsAppOrderAction = adminAction('orders.create', async (user, fd) => {
  const items: { variantId: string; quantity: number }[] = []
  fd.getAll('variantId').forEach((v, i) => {
    const q = Number(fd.getAll('quantity')[i])
    if (typeof v === 'string' && v && Number.isInteger(q) && q > 0) items.push({ variantId: v, quantity: q })
  })
  const feeRaw = str(fd, 'deliveryFee')
  const deliveryFeeUgx = feeRaw === '' ? undefined : parseUgx(feeRaw)
  const status = str(fd, 'initialStatus') === 'PENDING' ? 'PENDING' : 'CONFIRMED'
  const paymentStatus = (str(fd, 'paymentStatus') === 'PAID' ? 'PAID' : 'UNPAID') as PaymentStatus
  const { order } = await createOrder(
    {
      name: str(fd, 'name'),
      phone: str(fd, 'phone'),
      zoneId: str(fd, 'zoneId'),
      area: str(fd, 'area'),
      paymentMethod: str(fd, 'paymentMethod') as PaymentMethod,
      items,
      idempotencyKey: str(fd, 'idempotencyKey'),
      notes: optStr(fd, 'notes') ?? undefined,
    },
    {
      staff: {
        userId: user.id,
        channel: str(fd, 'channel') === 'YO_PLUG' ? 'YO_PLUG' : 'WHATSAPP',
        initialStatus: status,
        paymentStatus,
        deliveryFeeUgx,
      },
    },
  )
  await audit(user.id, 'order.logged', 'order', order.id, { reference: order.reference })
  if (bool(fd, 'notify')) await notifyOrder(order.id, status === 'CONFIRMED' ? 'ORDER_CONFIRMED' : 'ORDER_RECEIVED')
  refreshStore()
  redirect(`/admin/orders/${order.id}?logged=1`)
})

// ───────────────────────── Resellers ─────────────────────────

export const reviewApplicationAction = adminAction('resellers.manage', async (user, fd) => {
  const id = str(fd, 'applicationId')
  const decision = str(fd, 'decision')
  const note = optStr(fd, 'note')
  const app = await db.resellerApplication.findUniqueOrThrow({ where: { id }, include: { account: true } })
  if (decision === 'REJECT') {
    await db.resellerApplication.update({ where: { id }, data: { status: 'REJECTED', reviewNote: note, reviewedAt: new Date() } })
    await audit(user.id, 'reseller.reject', 'reseller_application', id)
    return { message: 'Application declined.' }
  }
  if (app.account) throw new AppError('EXISTS', 'This application already has a wholesale account.')
  const code = generateAccessCode()
  const existing = await db.wholesaleAccount.findUnique({ where: { phone: app.phone } })
  if (existing) throw new AppError('EXISTS', 'A wholesale account already uses this phone number.')
  await db.$transaction([
    db.resellerApplication.update({ where: { id }, data: { status: 'APPROVED', reviewNote: note, reviewedAt: new Date() } }),
    db.wholesaleAccount.create({
      data: { applicationId: id, name: app.businessName || app.name, phone: app.phone, accessCodeHash: await hashPassword(code) },
    }),
  ])
  await audit(user.id, 'reseller.approve', 'reseller_application', id)
  return {
    message: `Approved. Send ${app.name} this access code now — it won't be shown again.`,
    secret: code,
  }
})

export const resellerAccountAction = adminAction('resellers.manage', async (user, fd) => {
  const id = str(fd, 'accountId')
  const op = str(fd, 'op')
  if (op === 'reset') {
    const code = generateAccessCode()
    await db.wholesaleAccount.update({
      where: { id },
      data: { accessCodeHash: await hashPassword(code), sessionVersion: { increment: 1 } },
    })
    await audit(user.id, 'reseller.reset_code', 'wholesale_account', id)
    return { message: "New access code. Send it now — it won't be shown again.", secret: code }
  }
  const active = op === 'activate'
  await db.wholesaleAccount.update({ where: { id }, data: { isActive: active, sessionVersion: { increment: 1 } } })
  await audit(user.id, active ? 'reseller.activate' : 'reseller.deactivate', 'wholesale_account', id)
  return { message: active ? 'Account reactivated.' : 'Account deactivated and signed out.' }
})

export const bulkOrderStatusAction = adminAction('resellers.manage', async (user, fd) => {
  const id = str(fd, 'bulkId')
  const status = str(fd, 'status')
  if (!['NEW', 'IN_PROGRESS', 'FULFILLED', 'CANCELLED'].includes(status)) throw new AppError('STATUS', 'Choose a status.')
  await db.bulkOrderRequest.update({ where: { id }, data: { status: status as 'NEW' } })
  await audit(user.id, 'bulk.status', 'bulk_order', id, { status })
  return { message: 'Bulk order updated.' }
})

// ───────────────────────── Yo Plug ─────────────────────────

export const yoPlugSyncAction = adminAction('yoplug.manage', async (user) => {
  const r = await runYoPlugSync()
  await audit(user.id, 'yoplug.sync', 'integration', 'yoplug', r)
  revalidatePath('/admin/yoplug')
  return { message: r.message }
})

// ───────────────────────── Settings ─────────────────────────

export const saveStoreSettingsAction = adminAction('settings.manage', async (user, fd) => {
  const waRaw = str(fd, 'whatsapp')
  const wa = waRaw ? normalizeUgPhone(waRaw) : ''
  if (waRaw && !wa) throw new AppError('WA', 'Enter the WhatsApp Business number as a Ugandan mobile number.')
  const email = str(fd, 'email')
  if (email && !z.string().email().safeParse(email).success) throw new AppError('EMAIL', 'Enter a valid email.')
  const handle = (s: string) => s.replace(/^@/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30)
  await setSetting('store', {
    name: str(fd, 'name') || 'Gloria Harpa',
    domain: str(fd, 'domain') || 'gloriaharpa.store',
    location: str(fd, 'location') || 'Kampala, Uganda',
    email,
    phone: str(fd, 'phone'),
  })
  await setSetting('whatsapp', { number: wa ? wa.replace('+', '') : '' })
  await setSetting('social', { tiktok: handle(str(fd, 'tiktok')), instagram: handle(str(fd, 'instagram')) })
  await audit(user.id, 'settings.store', 'setting', 'store')
  refreshStore()
  return { message: 'Store settings saved.' }
})

export const saveZoneAction = adminAction('settings.manage', async (user, fd) => {
  const id = str(fd, 'zoneId')
  const quote = bool(fd, 'quote')
  const fee = quote ? null : parseUgx(fd.get('feeUgx'))
  if (!quote && fee === null) throw new AppError('FEE', 'Enter a fee, or tick "Courier quote".')
  await db.deliveryZone.update({
    where: { id },
    data: {
      name: str(fd, 'name'),
      description: optStr(fd, 'description'),
      etaText: optStr(fd, 'etaText'),
      feeUgx: fee,
      feeConfirmed: fee !== null && bool(fd, 'feeConfirmed'),
      allowsCashOnDelivery: bool(fd, 'allowsCashOnDelivery'),
      isActive: bool(fd, 'isActive'),
    },
  })
  await audit(user.id, 'settings.zone', 'delivery_zone', id, { fee })
  refreshStore()
  return { message: 'Delivery zone saved.' }
})

export const addZoneAction = adminAction('settings.manage', async (user, fd) => {
  const name = str(fd, 'name')
  if (name.length < 2) throw new AppError('NAME', 'Name the zone.')
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const z = await db.deliveryZone.create({ data: { name, slug, feeUgx: null, isActive: false, sortOrder: 99 } })
  await audit(user.id, 'settings.zone_add', 'delivery_zone', z.id)
  return { message: 'Zone added (inactive). Set its fee and switch it on.' }
})

export const savePaymentMethodsAction = adminAction('payments.manage', async (user, fd) => {
  const methods = await db.paymentMethodConfig.findMany()
  for (const m of methods) {
    await db.paymentMethodConfig.update({ where: { method: m.method }, data: { enabled: bool(fd, `enabled_${m.method}`) } })
  }
  await audit(user.id, 'settings.payment_methods', 'setting', 'payments')
  refreshStore()
  return { message: 'Payment methods saved.' }
})

export const saveNotificationSettingsAction = adminAction('settings.manage', async (user, fd) => {
  await setSetting('notifications', {
    smsEnabled: bool(fd, 'smsEnabled'),
    whatsappEnabled: bool(fd, 'whatsappEnabled'),
    notifyOn: fd.getAll('notifyOn').map(String),
  })
  await setSetting('stock', { defaultReorderLevel: Math.max(0, int(fd, 'defaultReorderLevel', 3)) })
  await audit(user.id, 'settings.notifications', 'setting', 'notifications')
  return { message: 'Saved.' }
})

export const saveContentPageAction = adminAction('settings.manage', async (user, fd) => {
  const slug = str(fd, 'slug')
  const title = str(fd, 'title')
  const body = str(fd, 'body')
  if (title.length < 2 || body.length < 2) throw new AppError('CONTENT', 'Add a title and some text.')
  await db.contentPage.update({
    where: { slug },
    data: { title: title.slice(0, 120), body: body.slice(0, 20000), isPlaceholder: !bool(fd, 'complete') },
  })
  await audit(user.id, 'content.update', 'content_page', slug)
  refreshStore()
  return { message: 'Page saved.' }
})

export const saveUserAction = adminAction('users.manage', async (user, fd) => {
  const id = optStr(fd, 'userId')
  const role = str(fd, 'role') as Role
  if (!['OWNER', 'MANAGER', 'STAFF'].includes(role)) throw new AppError('ROLE', 'Choose a role.')
  if (id) {
    if (id === user.id && (role !== 'OWNER' || !bool(fd, 'isActive'))) {
      throw new AppError('SELF', "You can't remove your own owner access.")
    }
    await db.user.update({
      where: { id },
      data: { role, isActive: bool(fd, 'isActive'), sessionVersion: { increment: 1 } },
    })
    await audit(user.id, 'user.update', 'user', id, { role })
    return { message: 'Team member updated.' }
  }
  const email = str(fd, 'email').toLowerCase()
  if (!z.string().email().safeParse(email).success) throw new AppError('EMAIL', 'Enter a valid email.')
  const name = str(fd, 'name')
  if (name.length < 2) throw new AppError('NAME', 'Enter their name.')
  const temp = generateAccessCode()
  const u = await db.user.create({ data: { email, name, role, passwordHash: await hashPassword(temp) } })
  await audit(user.id, 'user.create', 'user', u.id, { role })
  return { message: `Added. Give ${name} this temporary password and ask them to change it after signing in.`, secret: temp }
})
