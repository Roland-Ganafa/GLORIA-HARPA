import type { PaymentMethod } from '@prisma/client'

export type InitiateArgs = {
  paymentId: string
  orderReference: string
  amountUgx: number
  method: PaymentMethod
  phone: string // +2567XXXXXXXX
  customerName: string
  returnUrl: string // where card checkouts come back to
}

export type InitiateResult =
  | { ok: true; providerRef: string; redirectUrl?: string; message: string }
  | { ok: false; reason: string }

export type VerifyResult = {
  status: 'PAID' | 'PENDING' | 'FAILED'
  amountUgx?: number
  currency?: string
  reason?: string
  raw?: unknown
}

/**
 * A payment gateway (Flutterwave, Pesapal, ...). Implementations must:
 *  - keep secret keys server-side (env vars only),
 *  - verify every transaction with the gateway's API before an order is marked paid,
 *  - check the verified amount and currency against the order.
 */
export interface PaymentProvider {
  readonly name: string
  readonly isSandbox: boolean
  supports(method: PaymentMethod): boolean
  initiate(args: InitiateArgs): Promise<InitiateResult>
  verify(providerRef: string): Promise<VerifyResult>
  /** Validates a webhook's signature and returns the transaction reference to verify, or null. */
  parseWebhook(req: Request): Promise<{ providerRef: string } | null>
}

export const ONLINE_METHODS: PaymentMethod[] = ['MTN_MOMO', 'AIRTEL_MONEY', 'CARD']
export const isOnlineMethod = (m: PaymentMethod) => ONLINE_METHODS.includes(m)
