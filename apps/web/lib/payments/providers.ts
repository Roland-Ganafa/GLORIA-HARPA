import crypto from 'node:crypto'
import type { PaymentMethod } from '@prisma/client'
import { db } from '../db'
import type { InitiateArgs, InitiateResult, PaymentProvider, VerifyResult } from './types'

/** Used when no gateway account is connected: online payment methods are simply unavailable. */
class NotConfiguredProvider implements PaymentProvider {
  readonly name = 'none'
  readonly isSandbox = false
  constructor(public readonly reason: string) {}
  supports() {
    return false
  }
  async initiate(): Promise<InitiateResult> {
    return { ok: false, reason: this.reason }
  }
  async verify(): Promise<VerifyResult> {
    return { status: 'PENDING', reason: this.reason }
  }
  async parseWebhook() {
    return null
  }
}

/**
 * Development sandbox that imitates a mobile-money prompt.
 * State lives on the Payment row; a developer approves or declines it from the tracking page.
 * Refuses to load in production.
 */
class MockProvider implements PaymentProvider {
  readonly name = 'mock'
  readonly isSandbox = true
  supports(method: PaymentMethod) {
    return method === 'MTN_MOMO' || method === 'AIRTEL_MONEY' || method === 'CARD'
  }
  async initiate(args: InitiateArgs): Promise<InitiateResult> {
    const providerRef = `mock_${crypto.randomBytes(10).toString('hex')}`
    await db.payment.update({
      where: { id: args.paymentId },
      data: { raw: { mockStatus: 'PENDING', amountUgx: args.amountUgx, currency: 'UGX' } },
    })
    return {
      ok: true,
      providerRef,
      message:
        args.method === 'CARD'
          ? 'Test mode: approve the card payment from your tracking page.'
          : 'Test mode: approve the prompt from your tracking page.',
    }
  }
  async verify(providerRef: string): Promise<VerifyResult> {
    const p = await db.payment.findUnique({ where: { providerRef } })
    const raw = (p?.raw ?? {}) as { mockStatus?: string; amountUgx?: number; currency?: string }
    if (!p) return { status: 'FAILED', reason: 'Unknown transaction' }
    if (raw.mockStatus === 'PAID') return { status: 'PAID', amountUgx: raw.amountUgx, currency: raw.currency, raw }
    if (raw.mockStatus === 'FAILED') return { status: 'FAILED', reason: 'Declined in test mode', raw }
    return { status: 'PENDING', raw }
  }
  async parseWebhook(req: Request) {
    const secret = process.env.MOCK_WEBHOOK_SECRET || 'mock-secret'
    if (req.headers.get('x-mock-signature') !== secret) return null
    const body = (await req.json().catch(() => null)) as { providerRef?: string } | null
    return body?.providerRef ? { providerRef: body.providerRef } : null
  }
}

let cached: PaymentProvider | null = null

export function getPaymentProvider(): PaymentProvider {
  if (cached && process.env.NODE_ENV !== 'test') return cached
  const name = (process.env.PAYMENT_PROVIDER || '').toLowerCase()
  let provider: PaymentProvider
  if (name === 'mock') {
    provider =
      process.env.NODE_ENV === 'production'
        ? new NotConfiguredProvider('The test payment provider cannot be used in production.')
        : new MockProvider()
  } else if (name === 'flutterwave' || name === 'pesapal') {
    provider = new NotConfiguredProvider(
      `The ${name} adapter has not been built yet. It needs the merchant account and sandbox keys.`,
    )
  } else {
    provider = new NotConfiguredProvider('No payment gateway is connected yet.')
  }
  cached = provider
  return provider
}

export function resetPaymentProviderCache() {
  cached = null
}
