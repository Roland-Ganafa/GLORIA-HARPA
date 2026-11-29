import type { OrderStatus } from '@prisma/client'
import { db } from '../db'
import { AppError } from '../errors'
import { computeTotals } from '../pricing'
import { notifyOrder, statusTemplate } from '../notifications/service'

/** The customer-facing journey. Cancelled is admin-only and never shown as a step. */
export const ORDER_STEPS: OrderStatus[] = ['CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED']

const allowed: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PACKED', 'CANCELLED'],
  PACKED: ['ON_THE_WAY', 'CANCELLED'],
  ON_THE_WAY: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
}

export function nextStatuses(s: OrderStatus): OrderStatus[] {
  return allowed[s]
}

export async function updateOrderStatus(
  orderId: string,
  to: OrderStatus,
  userId: string,
  opts: { note?: string; riderName?: string; riderPhone?: string } = {},
) {
  const order = await db.order.findUnique({ where: { id: orderId } })
  if (!order) throw new AppError('NOT_FOUND', 'Order not found', 404)
  if (!allowed[order.status].includes(to)) {
    throw new AppError('BAD_TRANSITION', `An order that is ${order.status.toLowerCase()} can't move to ${to.toLowerCase()}.`)
  }
  if (to === 'CONFIRMED' && order.deliveryFeePending) {
    throw new AppError('FEE_PENDING', 'Set the courier fee before confirming this order.')
  }
  if (
    to === 'CONFIRMED' &&
    order.paymentMethod !== 'CASH_ON_DELIVERY' &&
    order.paymentStatus !== 'PAID' &&
    !opts.note?.trim()
  ) {
    throw new AppError('UNPAID', 'This order is not paid yet. Add a note explaining why you are confirming it.')
  }

  await db.$transaction(async (tx) => {
    // Optimistic check so two staff members can't both move the same order.
    const res = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: {
        status: to,
        ...(opts.riderName !== undefined ? { riderName: opts.riderName || null } : {}),
        ...(opts.riderPhone !== undefined ? { riderPhone: opts.riderPhone || null } : {}),
      },
    })
    if (res.count === 0) throw new AppError('CONFLICT', 'This order was just updated by someone else. Refresh and try again.', 409)
    await tx.orderStatusEvent.create({ data: { orderId, status: to, note: opts.note || null, userId } })

    if (to === 'CANCELLED') {
      // Return stock for everything on the order.
      const moves = await tx.stockMovement.findMany({ where: { orderId, reason: 'SALE' } })
      for (const m of moves) {
        const v = await tx.productVariant.update({
          where: { id: m.variantId },
          data: { stockQty: { increment: -m.delta } },
        })
        await tx.stockMovement.create({
          data: {
            variantId: m.variantId,
            delta: -m.delta,
            reason: 'CANCELLATION',
            balance: v.stockQty,
            orderId,
            userId,
            note: `Order ${order.reference} cancelled`,
          },
        })
      }
      await tx.payment.updateMany({ where: { orderId, status: 'PENDING' }, data: { status: 'FAILED', failureReason: 'Order cancelled' } })
    }
  })

  const template = statusTemplate[to]
  if (template) await notifyOrder(orderId, template)
}

/** Sets the courier fee on an upcountry order so the customer can pay the final total. */
export async function setDeliveryFee(orderId: string, feeUgx: number, userId: string) {
  const order = await db.order.findUnique({ where: { id: orderId } })
  if (!order) throw new AppError('NOT_FOUND', 'Order not found', 404)
  if (order.paymentStatus === 'PAID') throw new AppError('ALREADY_PAID', "This order is paid; the fee can't change.")
  if (order.status === 'CANCELLED' || order.status === 'DELIVERED') throw new AppError('CLOSED', 'This order is closed.')
  const totals = computeTotals([{ unitPriceUgx: order.subtotalUgx, quantity: 1 }], feeUgx)
  await db.$transaction([
    db.order.update({
      where: { id: orderId },
      data: { deliveryFeeUgx: feeUgx, deliveryFeePending: false, totalUgx: totals.totalUgx },
    }),
    db.orderStatusEvent.create({
      data: { orderId, status: order.status, note: `Delivery fee set to UGX ${feeUgx.toLocaleString('en-UG')}`, userId },
    }),
  ])
  await notifyOrder(orderId, 'DELIVERY_FEE_SET')
}
