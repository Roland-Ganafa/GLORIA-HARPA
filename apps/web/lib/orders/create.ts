import { z } from 'zod'
import {
  Prisma,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type SalesChannel,
} from '@prisma/client'
import { db } from '../db'
import { AppError } from '../errors'
import { normalizeUgPhone } from '../phone'
import { computeTotals, unitCost } from '../pricing'
import { generateTrackingToken } from '../auth/password'
import { getPaymentProvider } from '../payments/providers'
import { isOnlineMethod } from '../payments/types'

export const orderItemSchema = z.object({
  variantId: z.string().min(1).max(40),
  quantity: z.number().int().min(1).max(20),
  giftSelection: z.array(z.string().min(1).max(40)).length(3).optional(),
  giftNote: z.string().trim().max(200).optional(),
})

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  phone: z.string().trim().min(9, 'Please enter your phone number').max(20),
  zoneId: z.string().min(1, 'Choose where we should deliver'),
  area: z.string().trim().min(2, 'Tell us the area or a landmark').max(160),
  paymentMethod: z.enum(['MTN_MOMO', 'AIRTEL_MONEY', 'CASH_ON_DELIVERY', 'CARD']),
  items: z.array(orderItemSchema).min(1, 'Your bag is empty').max(30),
  source: z.enum(['website', 'yoplug']).optional(),
  idempotencyKey: z.string().min(8).max(100),
  notes: z.string().trim().max(500).optional(),
})

export type CheckoutInput = z.infer<typeof checkoutSchema>

export type CreateOrderOptions = {
  /** Staff-logged orders (e.g. from WhatsApp chats). */
  staff?: {
    userId: string
    channel: SalesChannel
    initialStatus: OrderStatus
    paymentStatus: PaymentStatus
    deliveryFeeUgx?: number | null // override, e.g. an agreed courier fee
  }
}

export class InsufficientStockError extends AppError {
  constructor(public items: { variantId: string; label: string; available: number; requested: number }[]) {
    super(
      'INSUFFICIENT_STOCK',
      items.map((i) => (i.available > 0 ? `Only ${i.available} left of ${i.label}` : `${i.label} is sold out`)).join('. '),
      409,
      items,
    )
  }
}

export function formatReference(n: number) {
  return `GH-${String(n).padStart(4, '0')}`
}

/**
 * Creates an order. All prices, fees, stock and payment availability are decided here on the server.
 * Stock is decremented with a conditional update inside the transaction, so two customers can never
 * buy the same last bottle.
 */
export async function createOrder(raw: unknown, opts: CreateOrderOptions = {}) {
  const parsed = checkoutSchema.safeParse(raw)
  if (!parsed.success) {
    throw new AppError('VALIDATION', parsed.error.issues[0]?.message ?? 'Please check your details', 422, parsed.error.flatten())
  }
  const input = parsed.data
  const staff = opts.staff

  const phone = normalizeUgPhone(input.phone)
  if (!phone) throw new AppError('INVALID_PHONE', 'Enter a Ugandan mobile number, e.g. 0772 123 456', 422)

  // Duplicate submission (double tap, retry after a timeout): return the original order.
  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } })
  if (existing) return { order: existing, duplicate: true }

  const zone = await db.deliveryZone.findFirst({ where: { id: input.zoneId, isActive: true } })
  if (!zone) throw new AppError('INVALID_ZONE', 'Choose a delivery area', 422)

  const method = input.paymentMethod as PaymentMethod
  if (!staff) {
    const cfg = await db.paymentMethodConfig.findUnique({ where: { method } })
    if (!cfg?.enabled) throw new AppError('PAYMENT_DISABLED', 'That payment method is not available right now.', 422)
    if (method === 'CASH_ON_DELIVERY' && !zone.allowsCashOnDelivery) {
      throw new AppError('COD_NOT_AVAILABLE', `Cash on delivery is not available for ${zone.name}.`, 422)
    }
    if (isOnlineMethod(method) && !getPaymentProvider().supports(method)) {
      throw new AppError(
        'PAYMENT_UNAVAILABLE',
        'Online payment is not available yet. Choose cash on delivery or send your order on WhatsApp.',
        422,
      )
    }
  }

  // Load every variant the order touches (including minis chosen for gift boxes).
  const ids = new Set<string>()
  input.items.forEach((i) => {
    ids.add(i.variantId)
    i.giftSelection?.forEach((g) => ids.add(g))
  })
  const variants = await db.productVariant.findMany({
    where: { id: { in: Array.from(ids) } },
    include: { product: { select: { id: true, name: true, status: true } } },
  })
  const byId = new Map(variants.map((v) => [v.id, v]))

  const need = new Map<string, number>()
  const add = (id: string, q: number) => need.set(id, (need.get(id) ?? 0) + q)

  const lines = input.items.map((item) => {
    const v = byId.get(item.variantId)
    if (!v || !v.isActive || v.product.status !== 'LIVE') {
      throw new AppError('UNAVAILABLE', 'Something in your bag is no longer available. Please review your bag.', 409)
    }
    if (v.priceUgx === null) throw new AppError('UNPRICED', `${v.product.name} isn't priced yet.`, 409)

    let giftSelection: { variantId: string; productName: string }[] | null = null
    if (v.kind === 'GIFT_BOX') {
      if (!item.giftSelection) throw new AppError('GIFT_SELECTION', 'Pick three minis for your gift box.', 422)
      giftSelection = item.giftSelection.map((gid) => {
        const g = byId.get(gid)
        if (!g || g.kind !== 'MINI' || !g.isActive || g.product.status !== 'LIVE') {
          throw new AppError('GIFT_SELECTION', 'One of the minis in your gift box is not available.', 409)
        }
        add(g.id, item.quantity)
        return { variantId: g.id, productName: g.product.name }
      })
    } else if (item.giftSelection) {
      throw new AppError('GIFT_SELECTION', 'Only gift boxes take a mini selection.', 422)
    }
    add(v.id, item.quantity)

    return {
      variantId: v.id,
      productName: v.product.name,
      variantLabel: v.label,
      unitPriceUgx: v.priceUgx,
      quantity: item.quantity,
      lineTotalUgx: v.priceUgx * item.quantity,
      unitCostUgx: unitCost(v),
      giftSelection: giftSelection ?? undefined,
      giftNote: v.kind === 'GIFT_BOX' ? item.giftNote || null : null,
    }
  })

  const fee = staff && staff.deliveryFeeUgx !== undefined ? staff.deliveryFeeUgx : zone.feeUgx
  const totals = computeTotals(lines, fee)

  let status: OrderStatus
  let paymentStatus: PaymentStatus
  if (staff) {
    status = staff.initialStatus
    paymentStatus = staff.paymentStatus
  } else {
    paymentStatus = 'UNPAID'
    // Cash on delivery in a fixed-fee zone is confirmed straight away; everything else waits
    // for payment or a courier quote.
    status = method === 'CASH_ON_DELIVERY' && !totals.deliveryFeePending ? 'CONFIRMED' : 'PENDING'
  }
  const channel: SalesChannel = staff ? staff.channel : input.source === 'yoplug' ? 'YO_PLUG' : 'WEBSITE'

  try {
    const order = await db.$transaction(async (tx) => {
      const short: InsufficientStockError['items'] = []
      const balances = new Map<string, number>()
      for (const [variantId, qty] of Array.from(need.entries())) {
        const res = await tx.productVariant.updateMany({
          where: { id: variantId, stockQty: { gte: qty } },
          data: { stockQty: { decrement: qty } },
        })
        const after = await tx.productVariant.findUnique({ where: { id: variantId }, select: { stockQty: true } })
        if (res.count === 0) {
          const v = byId.get(variantId)!
          short.push({
            variantId,
            label: `${v.product.name} (${v.label})`,
            available: Math.max(0, after?.stockQty ?? 0),
            requested: qty,
          })
        } else {
          balances.set(variantId, after!.stockQty)
        }
      }
      if (short.length) throw new InsufficientStockError(short)

      const customer = await tx.customer.upsert({
        where: { phone },
        create: { phone, name: input.name },
        update: { name: input.name },
      })

      const [{ nextval }] = await tx.$queryRaw<{ nextval: bigint }[]>`SELECT nextval('"Order_number_seq"')`
      const number = Number(nextval)

      const created = await tx.order.create({
        data: {
          number,
          reference: formatReference(number),
          trackingToken: generateTrackingToken(),
          idempotencyKey: input.idempotencyKey,
          channel,
          status,
          customerId: customer.id,
          customerName: input.name,
          customerPhone: phone,
          deliveryZoneId: zone.id,
          deliveryZoneName: zone.name,
          deliveryArea: input.area,
          deliveryFeeUgx: totals.deliveryFeeUgx,
          deliveryFeePending: totals.deliveryFeePending,
          subtotalUgx: totals.subtotalUgx,
          totalUgx: totals.totalUgx,
          paymentMethod: method,
          paymentStatus,
          notes: input.notes || null,
          createdById: staff?.userId ?? null,
          items: {
            create: lines.map((l) => ({
              ...l,
              giftSelection: l.giftSelection ? (l.giftSelection as Prisma.InputJsonValue) : Prisma.JsonNull,
            })),
          },
          statusEvents: {
            create: {
              status,
              userId: staff?.userId ?? null,
              note: staff
                ? `Logged by staff (${channel === 'WHATSAPP' ? 'WhatsApp' : channel})`
                : status === 'CONFIRMED'
                  ? 'Order placed — cash on delivery'
                  : totals.deliveryFeePending
                    ? 'Order received — courier fee to confirm'
                    : 'Order received — waiting for payment',
            },
          },
        },
      })

      for (const [variantId, qty] of Array.from(need.entries())) {
        await tx.stockMovement.create({
          data: {
            variantId,
            delta: -qty,
            reason: 'SALE',
            balance: balances.get(variantId)!,
            orderId: created.id,
            userId: staff?.userId ?? null,
          },
        })
      }

      if (staff && paymentStatus === 'PAID') {
        await tx.payment.create({
          data: {
            orderId: created.id,
            provider: 'manual',
            method,
            amountUgx: created.totalUgx,
            status: 'PAID',
            verifiedAt: new Date(),
            raw: { recordedBy: staff.userId, note: 'Recorded when logging the order' },
          },
        })
      }
      return created
    })
    return { order, duplicate: false }
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      const again = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } })
      if (again) return { order: again, duplicate: true }
    }
    throw e
  }
}
