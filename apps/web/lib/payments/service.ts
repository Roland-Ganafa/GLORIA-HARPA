import { db } from '../db'
import { AppError } from '../errors'
import { appUrl } from '../settings'
import { notifyOrder } from '../notifications/service'
import { getPaymentProvider } from './providers'
import { isOnlineMethod } from './types'

/** Starts a mobile-money / card payment for an order. Never marks anything as paid. */
export async function startPayment(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } })
  if (!order) throw new AppError('NOT_FOUND', 'Order not found', 404)
  if (!isOnlineMethod(order.paymentMethod)) throw new AppError('NOT_ONLINE', 'This order is not paid online.')
  if (order.status === 'CANCELLED') throw new AppError('CANCELLED', 'This order was cancelled.')
  if (order.paymentStatus === 'PAID') throw new AppError('ALREADY_PAID', 'This order is already paid.')
  if (order.paymentStatus === 'PENDING') {
    const open = await db.payment.findFirst({ where: { orderId, status: 'PENDING' }, orderBy: { createdAt: 'desc' } })
    if (open) return { payment: open, message: 'A payment request is already waiting for approval.' }
  }
  if (order.deliveryFeePending) {
    throw new AppError('FEE_PENDING', 'We need to confirm the courier fee before you pay.')
  }

  const provider = getPaymentProvider()
  if (!provider.supports(order.paymentMethod)) {
    throw new AppError('PAYMENT_UNAVAILABLE', 'Online payment is not available yet. Choose cash on delivery or order on WhatsApp.')
  }

  const payment = await db.payment.create({
    data: { orderId, provider: provider.name, method: order.paymentMethod, amountUgx: order.totalUgx, status: 'PENDING' },
  })
  const result = await provider.initiate({
    paymentId: payment.id,
    orderReference: order.reference,
    amountUgx: order.totalUgx,
    method: order.paymentMethod,
    phone: order.customerPhone,
    customerName: order.customerName,
    returnUrl: `${appUrl()}/track/${order.trackingToken}`,
  })

  if (!result.ok) {
    await db.$transaction([
      db.payment.update({ where: { id: payment.id }, data: { status: 'FAILED', failureReason: result.reason } }),
      db.order.update({ where: { id: orderId }, data: { paymentStatus: 'FAILED' } }),
    ])
    throw new AppError('PAYMENT_START_FAILED', result.reason)
  }

  const updated = await db.$transaction(async (tx) => {
    const p = await tx.payment.update({ where: { id: payment.id }, data: { providerRef: result.providerRef } })
    await tx.order.update({ where: { id: orderId }, data: { paymentStatus: 'PENDING' } })
    return p
  })
  return { payment: updated, message: result.message, redirectUrl: result.redirectUrl }
}

/**
 * Confirms a payment by asking the provider (never trusting the caller).
 * Marks the order paid only when the verified amount and currency match exactly.
 */
export async function confirmPayment(providerRef: string) {
  const payment = await db.payment.findUnique({ where: { providerRef }, include: { order: true } })
  if (!payment) throw new AppError('NOT_FOUND', 'Unknown payment', 404)
  if (payment.status === 'PAID') return { status: 'PAID' as const, alreadyProcessed: true }

  const provider = getPaymentProvider()
  if (provider.name !== payment.provider) {
    throw new AppError('PROVIDER_MISMATCH', 'This payment belongs to a different provider.', 409)
  }
  const v = await provider.verify(providerRef)

  if (v.status === 'PENDING') return { status: 'PENDING' as const, alreadyProcessed: false }

  if (v.status === 'FAILED') {
    await db.$transaction([
      db.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', failureReason: v.reason ?? 'Payment failed' },
      }),
      db.order.update({ where: { id: payment.orderId }, data: { paymentStatus: 'FAILED' } }),
    ])
    return { status: 'FAILED' as const, alreadyProcessed: false }
  }

  const amountOk = v.amountUgx === payment.amountUgx && v.amountUgx === payment.order.totalUgx
  const currencyOk = (v.currency ?? '').toUpperCase() === 'UGX'
  if (!amountOk || !currencyOk) {
    await db.payment.update({
      where: { id: payment.id },
      data: {
        status: 'FAILED',
        failureReason: `Verification mismatch: got ${v.amountUgx} ${v.currency}, expected ${payment.amountUgx} UGX`,
      },
    })
    await db.order.update({ where: { id: payment.orderId }, data: { paymentStatus: 'FAILED' } })
    return { status: 'FAILED' as const, alreadyProcessed: false, mismatch: true }
  }

  const confirmedNow = await db.$transaction(async (tx) => {
    // Guard against two webhooks racing: only the first update wins.
    const res = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: 'PAID' } },
      data: { status: 'PAID', verifiedAt: new Date() },
    })
    if (res.count === 0) return false
    const order = await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: 'PAID' } })
    if (order.status === 'PENDING') {
      await tx.order.update({ where: { id: order.id }, data: { status: 'CONFIRMED' } })
      await tx.orderStatusEvent.create({
        data: { orderId: order.id, status: 'CONFIRMED', note: 'Payment received' },
      })
    }
    return true
  })

  if (confirmedNow) {
    await notifyOrder(payment.orderId, 'PAYMENT_CONFIRMED')
  }
  return { status: 'PAID' as const, alreadyProcessed: !confirmedNow }
}

/** Staff records money received outside the gateway (cash on delivery, MoMo to the shop line, etc.). */
export async function recordManualPayment(orderId: string, userId: string, note: string) {
  const order = await db.order.findUnique({ where: { id: orderId } })
  if (!order) throw new AppError('NOT_FOUND', 'Order not found', 404)
  if (order.paymentStatus === 'PAID') throw new AppError('ALREADY_PAID', 'This order is already marked paid.')
  if (order.deliveryFeePending) throw new AppError('FEE_PENDING', 'Set the delivery fee first so the total is final.')
  await db.$transaction([
    db.payment.create({
      data: {
        orderId,
        provider: 'manual',
        method: order.paymentMethod,
        amountUgx: order.totalUgx,
        status: 'PAID',
        verifiedAt: new Date(),
        raw: { recordedBy: userId, note },
      },
    }),
    db.order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID' } }),
  ])
}
