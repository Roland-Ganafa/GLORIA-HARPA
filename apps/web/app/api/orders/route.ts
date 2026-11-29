import { NextResponse } from 'next/server'
import { createOrder } from '@/lib/orders/create'
import { startPayment } from '@/lib/payments/service'
import { isOnlineMethod } from '@/lib/payments/types'
import { notifyOrder } from '@/lib/notifications/service'
import { rateLimit } from '@/lib/rate-limit'
import { clientIpFrom, handleRouteError, jsonError } from '@/lib/http'
import { isAppError } from '@/lib/errors'

export async function POST(req: Request) {
  const limited = rateLimit(`order:${clientIpFrom(req)}`, 10, 10 * 60 * 1000)
  if (!limited.ok) return jsonError('RATE_LIMITED', 'Too many orders from this connection. Please wait a few minutes or order on WhatsApp.', 429)

  try {
    const body = await req.json().catch(() => null)
    const { order, duplicate } = await createOrder(body)

    let payment: { started: boolean; message?: string } = { started: false }
    if (!duplicate) {
      await notifyOrder(order.id, order.status === 'CONFIRMED' ? 'ORDER_CONFIRMED' : 'ORDER_RECEIVED')
      if (isOnlineMethod(order.paymentMethod) && !order.deliveryFeePending) {
        try {
          const r = await startPayment(order.id)
          payment = { started: true, message: r.message }
        } catch (e) {
          // The order stands; the customer can retry payment from the tracking page.
          payment = { started: false, message: isAppError(e) ? e.message : 'Payment could not start.' }
        }
      }
    }

    return NextResponse.json(
      { reference: order.reference, trackingToken: order.trackingToken, duplicate, payment },
      { status: duplicate ? 200 : 201 },
    )
  } catch (e) {
    return handleRouteError(e)
  }
}
