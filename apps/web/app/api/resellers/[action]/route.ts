import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { db } from '@/lib/db'
import { normalizeUgPhone } from '@/lib/phone'
import { verifyPassword } from '@/lib/auth/password'
import { RESELLER_COOKIE, cookieOptions, signSession } from '@/lib/auth/session'
import { getReseller } from '@/lib/auth/guard'
import { rateLimit, resetRateLimit } from '@/lib/rate-limit'
import { clientIpFrom, jsonError } from '@/lib/http'

const applySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  businessName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(20),
  email: z.string().trim().email('Enter a valid email').max(120).optional(),
  location: z.string().trim().min(2, 'Where are you based?').max(120),
  monthlyUnits: z.string().trim().max(40).optional(),
  message: z.string().trim().max(1000).optional(),
  website: z.string().max(0).optional(),
})

const loginSchema = z.object({ phone: z.string().trim().max(20), code: z.string().trim().min(6).max(20) })

const bulkSchema = z.object({
  items: z.array(z.object({ variantId: z.string().max(40), quantity: z.number().int().min(1).max(10000) })).min(1).max(50),
  notes: z.string().trim().max(1000).optional(),
})

export async function POST(req: Request, { params }: { params: { action: string } }) {
  const ip = clientIpFrom(req)
  const body = await req.json().catch(() => null)

  if (params.action === 'apply') {
    if (!rateLimit(`reseller-apply:${ip}`, 5, 60 * 60 * 1000).ok) return jsonError('RATE_LIMITED', 'Too many applications. Try again later.', 429)
    const parsed = applySchema.safeParse(body)
    if (!parsed.success) return jsonError('VALIDATION', parsed.error.issues[0]?.message ?? 'Please check your details', 422)
    const phone = normalizeUgPhone(parsed.data.phone)
    if (!phone) return jsonError('INVALID_PHONE', 'Enter a Ugandan mobile number, e.g. 0772 123 456.', 422)
    const { website: _hp, ...data } = parsed.data
    await db.resellerApplication.create({ data: { ...data, phone, email: data.email?.toLowerCase() } })
    return NextResponse.json({ ok: true })
  }

  if (params.action === 'login') {
    const parsed = loginSchema.safeParse(body)
    const phone = parsed.success ? normalizeUgPhone(parsed.data.phone) : null
    const key = `reseller-login:${ip}:${phone ?? 'x'}`
    if (!rateLimit(key, 5, 15 * 60 * 1000).ok) return jsonError('RATE_LIMITED', 'Too many attempts. Try again in 15 minutes.', 429)
    if (!parsed.success || !phone) return jsonError('INVALID', 'Phone number or access code is not right.', 401)
    const acct = await db.wholesaleAccount.findUnique({ where: { phone } })
    const ok = acct && acct.isActive && (await verifyPassword(parsed.data.code.toUpperCase(), acct.accessCodeHash))
    if (!ok || !acct) return jsonError('INVALID', 'Phone number or access code is not right.', 401)
    resetRateLimit(key)
    const { token, maxAge } = await signSession({ sub: acct.id, kind: 'reseller', v: acct.sessionVersion })
    cookies().set(RESELLER_COOKIE, token, cookieOptions(maxAge))
    return NextResponse.json({ ok: true })
  }

  if (params.action === 'logout') {
    cookies().delete(RESELLER_COOKIE)
    return NextResponse.json({ ok: true })
  }

  if (params.action === 'bulk') {
    const reseller = await getReseller()
    if (!reseller) return jsonError('UNAUTHENTICATED', 'Please log in again.', 401)
    if (!rateLimit(`bulk:${reseller.id}`, 10, 60 * 60 * 1000).ok) return jsonError('RATE_LIMITED', 'Too many requests. Try again later.', 429)
    const parsed = bulkSchema.safeParse(body)
    if (!parsed.success) return jsonError('VALIDATION', 'Add at least one item with a quantity.', 422)
    const variants = await db.productVariant.findMany({
      where: { id: { in: parsed.data.items.map((i) => i.variantId) }, isActive: true, product: { status: { not: 'DRAFT' } } },
      include: { product: { select: { name: true } } },
    })
    const items = parsed.data.items
      .map((i) => {
        const v = variants.find((x) => x.id === i.variantId)
        return v
          ? { variantId: v.id, productName: v.product.name, label: v.label, quantity: i.quantity, wholesalePriceUgx: v.wholesalePriceUgx }
          : null
      })
      .filter(Boolean)
    if (!items.length) return jsonError('VALIDATION', 'Those items are not available.', 422)
    await db.bulkOrderRequest.create({ data: { accountId: reseller.id, items, notes: parsed.data.notes || null } })
    return NextResponse.json({ ok: true })
  }

  return jsonError('NOT_FOUND', 'Unknown action', 404)
}
