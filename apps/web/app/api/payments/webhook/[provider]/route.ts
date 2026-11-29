import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { confirmPayment } from '@/lib/payments/service'
import { getPaymentProvider } from '@/lib/payments/providers'

/**
 * Payment gateway webhook. The body is only used to find the transaction; the order is marked
 * paid after confirmPayment() re-verifies it with the provider's API (amount + currency).
 */
export async function POST(req: Request, { params }: { params: { provider: string } }) {
  const provider = getPaymentProvider()
  if (provider.name !== params.provider) return NextResponse.json({ ok: false }, { status: 404 })

  const hit = await provider.parseWebhook(req)
  if (!hit) {
    await db.integrationLog.create({
      data: { provider: 'payments', action: 'webhook.rejected', success: false, message: 'Signature check failed or no reference' },
    })
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  try {
    const r = await confirmPayment(hit.providerRef)
    await db.integrationLog.create({
      data: { provider: 'payments', action: 'webhook', success: true, message: `${hit.providerRef}: ${r.status}` },
    })
    return NextResponse.json({ ok: true })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    await db.integrationLog.create({ data: { provider: 'payments', action: 'webhook', success: false, message } })
    return NextResponse.json({ ok: false }, { status: 200 }) // acknowledged; logged for follow-up
  }
}
