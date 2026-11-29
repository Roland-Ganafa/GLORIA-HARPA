'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Alert, Button } from '../ui/primitives'

/** Shown on the tracking page while an online payment is outstanding. Never claims success without the server. */
export function PaymentPanel({
  token,
  status,
  methodLabel,
  totalLabel,
  testMode,
  available,
}: {
  token: string
  status: string
  methodLabel: string
  totalLabel: string
  testMode: boolean
  available: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null)

  async function call(action: 'start' | 'status' | 'mock', outcome?: 'PAID' | 'FAILED') {
    setBusy(action + (outcome ?? ''))
    setMessage(null)
    try {
      const res = await fetch(`/api/payments/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, outcome }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setMessage({ tone: 'error', text: json?.error?.message ?? 'Something went wrong.' })
      } else if (json.status === 'PAID') {
        setMessage({ tone: 'success', text: 'Payment received. Thank you!' })
      } else if (json.status === 'FAILED') {
        setMessage({ tone: 'error', text: 'The payment did not go through. You can try again.' })
      } else if (json.status === 'PENDING') {
        setMessage({ tone: 'info', text: 'Still waiting for your approval.' })
      } else if (json.message) {
        setMessage({ tone: 'info', text: json.message })
      }
      if (json.redirectUrl) window.location.href = json.redirectUrl
      router.refresh()
    } catch {
      setMessage({ tone: 'error', text: "You seem to be offline. Nothing was charged — try again when you're back online." })
    } finally {
      setBusy(null)
    }
  }

  if (!available) {
    return (
      <Alert tone="warning" title="Online payment isn't available yet" className="mt-4">
        Message us on WhatsApp and we&apos;ll arrange payment with you.
      </Alert>
    )
  }

  return (
    <section aria-labelledby="pay-title" className="card mt-4 p-5">
      <h2 id="pay-title" className="font-sans text-[16px] font-bold">
        {status === 'FAILED' ? 'Payment did not go through' : status === 'PENDING' ? 'Approve the prompt on your phone' : 'Payment needed'}
      </h2>
      <p className="mt-1 text-[15px] text-muted">
        {status === 'PENDING'
          ? `We sent a ${methodLabel} request for ${totalLabel}. Approve it with your PIN, then check below.`
          : `Pay ${totalLabel} with ${methodLabel} to confirm your order.`}
      </p>
      {testMode && (
        <Alert tone="warning" className="mt-3">
          Test mode — no real money moves.
          {status === 'PENDING' && (
            <span className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => call('mock', 'PAID')} disabled={!!busy}>Approve test payment</Button>
              <Button size="sm" variant="secondary" onClick={() => call('mock', 'FAILED')} disabled={!!busy}>Decline</Button>
            </span>
          )}
        </Alert>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {status === 'PENDING' ? (
          <Button variant="secondary" onClick={() => call('status')} disabled={!!busy}>
            {busy === 'status' ? 'Checking…' : 'I approved it — check payment'}
          </Button>
        ) : (
          <Button onClick={() => call('start')} disabled={!!busy}>
            {busy === 'start' ? 'Sending…' : status === 'FAILED' ? 'Try payment again' : `Pay ${totalLabel}`}
          </Button>
        )}
      </div>
      <div aria-live="polite">{message && <Alert tone={message.tone} className="mt-3">{message.text}</Alert>}</div>
    </section>
  )
}
