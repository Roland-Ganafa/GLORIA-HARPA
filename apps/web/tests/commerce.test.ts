import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/lib/db'
import { createOrder } from '@/lib/orders/create'
import { setDeliveryFee, updateOrderStatus } from '@/lib/orders/status'
import { confirmPayment, recordManualPayment, startPayment } from '@/lib/payments/service'
import { resetPaymentProviderCache } from '@/lib/payments/providers'
import { adjustStock, setStockCount } from '@/lib/stock'
import { dashboardMetrics } from '@/lib/analytics'
import { runYoPlugSync } from '@/lib/yoplug/sync'
import { checkout, resetDb, seedCatalogue, stockOf } from './helpers'

let c: Awaited<ReturnType<typeof seedCatalogue>>

beforeEach(async () => {
  process.env.PAYMENT_PROVIDER = 'mock'
  resetPaymentProviderCache()
  await resetDb()
  c = await seedCatalogue()
})
afterAll(() => db.$disconnect())

describe('checkout and orders', () => {
  it('creates a cash-on-delivery order in Kampala with server-side totals, stock and history', async () => {
    const { order } = await createOrder(
      checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 1 }, { variantId: c.bloomMini, quantity: 1 }] }),
    )
    expect(order.reference).toBe('GH-0001')
    expect(order.subtotalUgx).toBe(155000)
    expect(order.deliveryFeeUgx).toBe(5000)
    expect(order.totalUgx).toBe(160000)
    expect(order.status).toBe('CONFIRMED')
    expect(order.paymentStatus).toBe('UNPAID')
    expect(order.channel).toBe('WEBSITE')
    expect(order.customerPhone).toBe('+256772123456')
    expect(order.trackingToken.length).toBeGreaterThanOrEqual(32)
    expect(await stockOf(c.goldFull)).toBe(4)
    expect(await stockOf(c.bloomMini)).toBe(4)
    expect(await db.stockMovement.count({ where: { orderId: order.id, reason: 'SALE' } })).toBe(2)
    expect(await db.orderStatusEvent.count({ where: { orderId: order.id } })).toBe(1)
    const items = await db.orderItem.findMany({ where: { orderId: order.id } })
    expect(items.find((i) => i.variantId === c.bloomMini)?.unitCostUgx).toBe(15000)
    expect(items.find((i) => i.variantId === c.goldFull)?.unitCostUgx).toBeNull()
  })

  it('ignores any price the browser sends', async () => {
    const { order } = await createOrder(
      checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 1, priceUgx: 1 }], totalUgx: 1 }),
    )
    expect(order.totalUgx).toBe(125000)
  })

  it('returns the same order for a duplicate submission (double tap)', async () => {
    const input = checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] })
    const a = await createOrder(input)
    const b = await createOrder(input)
    expect(b.duplicate).toBe(true)
    expect(b.order.id).toBe(a.order.id)
    expect(await stockOf(c.goldMini)).toBe(4)
  })

  it('refuses to oversell, with a clear message, and leaves stock untouched', async () => {
    await expect(
      createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 6 }] })),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK', message: expect.stringContaining('Only 5 left') })
    expect(await stockOf(c.goldFull)).toBe(5)
    expect(await db.order.count()).toBe(0)
  })

  it('never sells the last bottle twice under concurrent checkouts', async () => {
    await setStockCount(c.goldFull, 1, c.owner.id)
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 1 }] }))),
    )
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    expect(await stockOf(c.goldFull)).toBe(0)
  })

  it('limits cash on delivery to zones that allow it', async () => {
    await expect(
      createOrder(checkout({ zoneId: c.wakiso.id, items: [{ variantId: c.goldMini, quantity: 1 }] })),
    ).rejects.toMatchObject({ code: 'COD_NOT_AVAILABLE' })
  })

  it('validates input', async () => {
    await expect(createOrder(checkout({ zoneId: c.kampala.id, items: [] }))).rejects.toMatchObject({ code: 'VALIDATION' })
    await expect(createOrder(checkout({ zoneId: c.kampala.id, name: '', items: [{ variantId: c.goldMini, quantity: 1 }] }))).rejects.toMatchObject({ code: 'VALIDATION' })
    await expect(createOrder(checkout({ zoneId: c.kampala.id, phone: '0412 123 456', items: [{ variantId: c.goldMini, quantity: 1 }] }))).rejects.toMatchObject({ code: 'INVALID_PHONE' })
    await expect(createOrder(checkout({ zoneId: 'nope', items: [{ variantId: c.goldMini, quantity: 1 }] }))).rejects.toMatchObject({ code: 'INVALID_ZONE' })
    await expect(createOrder(null)).rejects.toMatchObject({ code: 'VALIDATION' })
  })

  it('will not sell draft, coming-soon or unpriced products', async () => {
    await db.product.update({ where: { id: c.gold.id }, data: { status: 'COMING_SOON' } })
    await expect(createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 1 }] }))).rejects.toMatchObject({ code: 'UNAVAILABLE' })
    await db.productVariant.update({ where: { id: c.bloomMini }, data: { priceUgx: null } })
    await expect(createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.bloomMini, quantity: 1 }] }))).rejects.toMatchObject({ code: 'UNPRICED' })
  })

  it('respects payment methods switched off in settings', async () => {
    await db.paymentMethodConfig.update({ where: { method: 'CASH_ON_DELIVERY' }, data: { enabled: false } })
    await expect(createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] }))).rejects.toMatchObject({ code: 'PAYMENT_DISABLED' })
  })

  it('blocks online payment methods when no gateway is connected', async () => {
    process.env.PAYMENT_PROVIDER = ''
    resetPaymentProviderCache()
    await expect(
      createOrder(checkout({ zoneId: c.kampala.id, paymentMethod: 'MTN_MOMO', items: [{ variantId: c.goldMini, quantity: 1 }] })),
    ).rejects.toMatchObject({ code: 'PAYMENT_UNAVAILABLE' })
  })

  it('takes stock for the gift box and each chosen mini', async () => {
    const { order } = await createOrder(
      checkout({
        zoneId: c.kampala.id,
        items: [{ variantId: c.boxVariant, quantity: 1, giftSelection: [c.goldMini, c.goldMini, c.royalMini], giftNote: 'Happy birthday!' }],
      }),
    )
    expect(order.subtotalUgx).toBe(100000)
    expect(await stockOf(c.boxVariant)).toBe(4)
    expect(await stockOf(c.goldMini)).toBe(3)
    expect(await stockOf(c.royalMini)).toBe(4)
    const item = await db.orderItem.findFirstOrThrow({ where: { orderId: order.id } })
    expect(item.giftNote).toBe('Happy birthday!')
  })

  it('rejects gift boxes without exactly three valid minis', async () => {
    await expect(createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.boxVariant, quantity: 1 }] }))).rejects.toMatchObject({ code: 'GIFT_SELECTION' })
    await expect(
      createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.boxVariant, quantity: 1, giftSelection: [c.goldFull, c.goldMini, c.goldMini] }] })),
    ).rejects.toMatchObject({ code: 'GIFT_SELECTION' })
  })

  it('attributes Yo Plug deep-link orders to the Yo Plug channel', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, source: 'yoplug', items: [{ variantId: c.goldMini, quantity: 1 }] }))
    expect(order.channel).toBe('YO_PLUG')
  })
})

describe('upcountry courier quotes', () => {
  it('holds the order until the fee is set, then allows payment', async () => {
    const { order } = await createOrder(
      checkout({ zoneId: c.upcountry.id, paymentMethod: 'MTN_MOMO', items: [{ variantId: c.goldFull, quantity: 1 }] }),
    )
    expect(order.status).toBe('PENDING')
    expect(order.deliveryFeePending).toBe(true)
    expect(order.totalUgx).toBe(120000)
    await expect(startPayment(order.id)).rejects.toMatchObject({ code: 'FEE_PENDING' })
    await expect(updateOrderStatus(order.id, 'CONFIRMED', c.owner.id, { note: 'x' })).rejects.toMatchObject({ code: 'FEE_PENDING' })
    await setDeliveryFee(order.id, 15000, c.owner.id)
    const after = await db.order.findUniqueOrThrow({ where: { id: order.id } })
    expect(after.totalUgx).toBe(135000)
    expect(after.deliveryFeePending).toBe(false)
    await startPayment(order.id)
  })
})

describe('payments (sandbox provider)', () => {
  async function momoOrder() {
    const { order } = await createOrder(
      checkout({ zoneId: c.kampala.id, paymentMethod: 'MTN_MOMO', items: [{ variantId: c.goldFull, quantity: 1 }] }),
    )
    return order
  }

  it('does not mark an order paid when the prompt is only sent', async () => {
    const order = await momoOrder()
    expect(order.status).toBe('PENDING')
    const { payment } = await startPayment(order.id)
    expect(payment.status).toBe('PENDING')
    const r = await confirmPayment(payment.providerRef!)
    expect(r.status).toBe('PENDING')
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus).toBe('PENDING')
  })

  it('confirms the order only after the provider verifies the exact amount', async () => {
    const order = await momoOrder()
    const { payment } = await startPayment(order.id)
    await db.payment.update({ where: { id: payment.id }, data: { raw: { mockStatus: 'PAID', amountUgx: 125000, currency: 'UGX' } } })
    expect((await confirmPayment(payment.providerRef!)).status).toBe('PAID')
    const after = await db.order.findUniqueOrThrow({ where: { id: order.id } })
    expect(after.paymentStatus).toBe('PAID')
    expect(after.status).toBe('CONFIRMED')
    // A replayed webhook changes nothing.
    expect((await confirmPayment(payment.providerRef!)).alreadyProcessed).toBe(true)
    expect(await db.orderStatusEvent.count({ where: { orderId: order.id, status: 'CONFIRMED' } })).toBe(1)
  })

  it('rejects a verified payment with the wrong amount or currency', async () => {
    const order = await momoOrder()
    const { payment } = await startPayment(order.id)
    await db.payment.update({ where: { id: payment.id }, data: { raw: { mockStatus: 'PAID', amountUgx: 1000, currency: 'UGX' } } })
    expect((await confirmPayment(payment.providerRef!)).status).toBe('FAILED')
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus).toBe('FAILED')
  })

  it('records a declined payment and lets the customer try again', async () => {
    const order = await momoOrder()
    const first = await startPayment(order.id)
    await db.payment.update({ where: { id: first.payment.id }, data: { raw: { mockStatus: 'FAILED' } } })
    expect((await confirmPayment(first.payment.providerRef!)).status).toBe('FAILED')
    const second = await startPayment(order.id)
    expect(second.payment.id).not.toBe(first.payment.id)
  })

  it('records cash received manually without a gateway', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] }))
    await recordManualPayment(order.id, c.owner.id, 'Cash from rider')
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus).toBe('PAID')
    await expect(recordManualPayment(order.id, c.owner.id, 'again')).rejects.toMatchObject({ code: 'ALREADY_PAID' })
  })
})

describe('order lifecycle', () => {
  it('moves Confirmed → Packed → On the way → Delivered, recording rider and history', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] }))
    await updateOrderStatus(order.id, 'PACKED', c.owner.id)
    await updateOrderStatus(order.id, 'ON_THE_WAY', c.owner.id, { riderName: 'Moses', riderPhone: '+256700000000' })
    await updateOrderStatus(order.id, 'DELIVERED', c.owner.id)
    const after = await db.order.findUniqueOrThrow({ where: { id: order.id }, include: { statusEvents: true } })
    expect(after.status).toBe('DELIVERED')
    expect(after.riderName).toBe('Moses')
    expect(after.statusEvents.map((e) => e.status)).toEqual(['CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED'])
  })

  it('rejects skipping or reversing steps', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] }))
    await expect(updateOrderStatus(order.id, 'DELIVERED', c.owner.id)).rejects.toMatchObject({ code: 'BAD_TRANSITION' })
    await updateOrderStatus(order.id, 'PACKED', c.owner.id)
    await expect(updateOrderStatus(order.id, 'CONFIRMED', c.owner.id)).rejects.toMatchObject({ code: 'BAD_TRANSITION' })
  })

  it('needs a note to confirm an unpaid online order', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, paymentMethod: 'MTN_MOMO', items: [{ variantId: c.goldMini, quantity: 1 }] }))
    await expect(updateOrderStatus(order.id, 'CONFIRMED', c.owner.id)).rejects.toMatchObject({ code: 'UNPAID' })
    await updateOrderStatus(order.id, 'CONFIRMED', c.owner.id, { note: 'Paid to shop MoMo line' })
  })

  it('returns stock when an order is cancelled', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 2 }] }))
    expect(await stockOf(c.goldFull)).toBe(3)
    await updateOrderStatus(order.id, 'CANCELLED', c.owner.id, { note: 'Customer changed mind' })
    expect(await stockOf(c.goldFull)).toBe(5)
    expect(await db.stockMovement.count({ where: { orderId: order.id, reason: 'CANCELLATION' } })).toBe(1)
  })

  it('records customer updates honestly when no SMS/WhatsApp provider is connected', async () => {
    const { order } = await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] }))
    await updateOrderStatus(order.id, 'PACKED', c.owner.id)
    const notes = await db.notification.findMany({ where: { orderId: order.id } })
    expect(notes.length).toBeGreaterThan(0)
    expect(notes.every((n) => n.status === 'NOT_CONFIGURED' && n.sentAt === null)).toBe(true)
    expect(notes[0].body).toContain('/track/')
  })
})

describe('WhatsApp orders logged by staff', () => {
  it('records the order, the channel and the stock change', async () => {
    const { order } = await createOrder(
      checkout({ zoneId: c.wakiso.id, items: [{ variantId: c.goldMini, quantity: 2 }] }),
      { staff: { userId: c.owner.id, channel: 'WHATSAPP', initialStatus: 'CONFIRMED', paymentStatus: 'PAID', deliveryFeeUgx: 8000 } },
    )
    expect(order.channel).toBe('WHATSAPP')
    expect(order.totalUgx).toBe(78000)
    expect(order.paymentStatus).toBe('PAID')
    expect(order.createdById).toBe(c.owner.id)
    expect(await stockOf(c.goldMini)).toBe(3)
    expect(await db.payment.count({ where: { orderId: order.id, provider: 'manual', status: 'PAID' } })).toBe(1)
  })
})

describe('stock management', () => {
  it('records restocks and counts, and never goes negative', async () => {
    await adjustStock(c.goldFull, 10, 'RESTOCK', c.owner.id, 'Delivery from supplier')
    expect(await stockOf(c.goldFull)).toBe(15)
    await expect(adjustStock(c.goldFull, -20, 'ADJUSTMENT', c.owner.id)).rejects.toMatchObject({ code: 'INSUFFICIENT_STOCK' })
    await setStockCount(c.goldFull, 7, c.owner.id)
    const last = await db.stockMovement.findFirstOrThrow({ where: { variantId: c.goldFull }, orderBy: { createdAt: 'desc' } })
    expect(last).toMatchObject({ delta: -8, balance: 7, reason: 'ADJUSTMENT' })
  })
})

describe('dashboard and Yo Plug', () => {
  it('shows no invented metrics when there are no orders', async () => {
    const m = await dashboardMetrics()
    expect(m.salesWeek).toBeNull()
    expect(m.aov).toBeNull()
    expect(m.grossMargin).toBeNull()
    expect(m.repeatRate).toBeNull()
  })

  it('computes margin only from lines with known costs and counts repeat buyers', async () => {
    await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldMini, quantity: 1 }] }))
    await createOrder(checkout({ zoneId: c.kampala.id, items: [{ variantId: c.goldFull, quantity: 1 }] }))
    const m = await dashboardMetrics()
    expect(m.salesWeek).toBe(40000 + 125000)
    expect(m.grossMargin).toBeCloseTo((35000 - 15000) / 35000)
    expect(m.uncostedLines).toBe(1)
    expect(m.repeatRate).toBe(1)
    expect(m.channels.WEBSITE.orders).toBe(2)
  })

  it('never reports a Yo Plug sync that did not happen', async () => {
    const r = await runYoPlugSync()
    expect(r.sent).toBe(false)
    expect(await db.product.count({ where: { yoPlugState: 'SYNCED' } })).toBe(0)
    const state = await db.integrationState.findUniqueOrThrow({ where: { provider: 'yoplug' } })
    expect(state.status).toBe('NOT_CONFIGURED')
    expect(state.lastSuccessAt).toBeNull()
  })
})
