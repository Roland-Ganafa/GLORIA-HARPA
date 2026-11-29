'use client'

import { useState } from 'react'
import { ugx } from '@/lib/format'
import { Alert, Button } from '../ui/primitives'

type Row = { variantId: string; name: string; label: string; wholesalePriceUgx: number | null; comingSoon: boolean }

export function BulkOrderForm({ rows }: { rows: Row[] }) {
  const [qty, setQty] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)

  const items = Object.entries(qty)
    .map(([variantId, q]) => ({ variantId, quantity: parseInt(q, 10) }))
    .filter((i) => Number.isInteger(i.quantity) && i.quantity > 0)
  const estimate = items.reduce((s, i) => s + (rows.find((r) => r.variantId === i.variantId)?.wholesalePriceUgx ?? 0) * i.quantity, 0)
  const unpriced = items.some((i) => rows.find((r) => r.variantId === i.variantId)?.wholesalePriceUgx == null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!items.length) return setError('Add a quantity for at least one item.')
    setState('busy')
    setError(null)
    const res = await fetch('/api/resellers/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, notes: notes || undefined }),
    }).catch(() => null)
    const json = await res?.json().catch(() => ({}))
    if (!res?.ok) {
      setError(json?.error?.message ?? 'Could not send. Please try again.')
      setState('idle')
      return
    }
    setState('done')
  }

  async function logout() {
    await fetch('/api/resellers/logout', { method: 'POST' })
    window.location.href = '/resellers'
  }

  if (state === 'done') {
    return <Alert tone="success" className="mt-6"><strong>Bulk order sent.</strong> We&apos;ll confirm stock, totals and delivery with you on WhatsApp.</Alert>
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <div className="overflow-x-auto rounded-card border border-line">
        <table className="w-full min-w-[480px] text-left text-[15px]">
          <caption className="sr-only">Wholesale price list</caption>
          <thead className="bg-softblush">
            <tr>
              <th scope="col" className="px-4 py-3">Scent</th>
              <th scope="col" className="px-4 py-3 text-right">Wholesale</th>
              <th scope="col" className="w-28 px-4 py-3">Quantity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-paper">
            {rows.map((r) => (
              <tr key={r.variantId}>
                <th scope="row" className="px-4 py-2 font-semibold">
                  {r.name} <span className="font-normal text-muted">· {r.label}</span>
                  {r.comingSoon && <span className="block text-sm font-normal text-muted">Coming soon</span>}
                </th>
                <td className="px-4 py-2 text-right">{r.wholesalePriceUgx === null ? 'On request' : ugx(r.wholesalePriceUgx)}</td>
                <td className="px-4 py-2">
                  <label className="sr-only" htmlFor={`q-${r.variantId}`}>Quantity of {r.name}, {r.label}</label>
                  <input
                    id={`q-${r.variantId}`}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className="field-input h-11"
                    value={qty[r.variantId] ?? ''}
                    onChange={(e) => setQty({ ...qty, [r.variantId]: e.target.value.replace(/\D/g, '').slice(0, 5) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4">
        <label htmlFor="bulk-notes" className="field-label">Notes <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="bulk-notes" className="field-input" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery location, timing, anything else" />
      </div>
      <p className="mt-3 text-[15px]">
        Estimated: <strong>{ugx(estimate)}</strong>
        {unpriced && <span className="text-muted"> + items priced on request</span>}
      </p>
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send bulk order'}</Button>
        <Button type="button" variant="ghost" onClick={logout}>Log out</Button>
      </div>
    </form>
  )
}
