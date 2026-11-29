import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { confirmPayment, startPayment } from '@/lib/payments/service'
import { getPaymentProvider } from '@/lib/payments/providers'
import { rateLimit } from '@/lib/rate-limit'
import { clientIpFrom, handleRouteError, jsonError } from '@/lib/http'

const schema = z.object({ token: z.string().min(20).max(64), outcome: z.enum(['PAID', 'FAILED']).optional() })

/**
 * Customer payment actions, authorised by the unguessable tracking token:
 *   POST /api/payments/start   — (re)send the payment prompt
 *   POST /api/payments/status  — ask the provider whether it's paid
 *   POST /api/payments/mock    — development sandbox only: approve or decline the simulated prompt
 */
export async function POST(req: Request, { params }: { params: { action: string } }) {
  const limited = rateLimit(`pay:${clientIpFrom(req)}`, 30, 10 * 60 * 1000)
  if (!limited.ok) return jsonError('RATE_LIMITED', 'Please wait a moment and try again.', 429)

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError('VALIDATION', 'Invalid request', 422)
  const order = await db.order.findUnique({ where: { trackingToken: parsed.data.token } })
  if (!order) return jsonError('NOT_FOUND', 'Order not found', 404)

  try {
    if (params.action === 'start') {
      const r = await startPayment(order.id)
      return NextResponse.json({ ok: true, message: r.message, redirectUrl: r.redirectUrl ?? null })
    }

    const pending = await db.payment.findFirst({
      where: { orderId: order.id, status: 'PENDING', providerRef: { not: null } },
      orderBy: { createdAt: 'desc' },
    })

    if (params.action === 'status') {
      if (!pending) return NextResponse.json({ status: order.paymentStatus })
      const r = await confirmPayment(pending.providerRef!)
      return NextResponse.json({ status: r.status })
    }

    if (params.action === 'mock') {
      const provider = getPaymentProvider()
      if (provider.name !== 'mock' || process.env.NODE_ENV === 'production') {
        return jsonError('NOT_AVAILABLE', 'Test payments are not available.', 404)
      }
      if (!pending) return jsonError('NO_PAYMENT', 'There is no payment waiting for approval.', 409)
      const raw = (pending.raw ?? {}) as Record<string, unknown>
      await db.payment.update({ where: { id: pending.id }, data: { raw: { ...raw, mockStatus: parsed.data.outcome ?? 'PAID' } } })
      const r = await confirmPayment(pending.providerRef!)
      return NextResponse.json({ status: r.status })
    }

    return jsonError('NOT_FOUND', 'Unknown action', 404)
  } catch (e) {
    return handleRouteError(e)
  }
}
