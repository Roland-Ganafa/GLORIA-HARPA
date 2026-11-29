'use client'

import { useMemo, useState } from 'react'
import { ugx } from '@/lib/format'
import type { ActionState } from '@/app/admin/action-utils'
import { IconPlus, IconTrash } from '../ui/icons'
import { Button } from '../ui/primitives'
import { ActionForm, Submit } from './ActionForm'

type Zone = { id: string; name: string; feeUgx: number | null }
type Variant = { id: string; name: string; priceUgx: number; stockQty: number }

export function LogOrderForm({
  action,
  zones,
  variants,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>
  zones: Zone[]
  variants: Variant[]
}) {
  const [rows, setRows] = useState([{ key: 1, variantId: variants[0]?.id ?? '', quantity: 1 }])
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? '')
  const [fee, setFee] = useState('')
  const idem = useMemo(() => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now())), [])
  const zone = zones.find((z) => z.id === zoneId)
  const subtotal = rows.reduce((s, r) => s + (variants.find((v) => v.id === r.variantId)?.priceUgx ?? 0) * r.quantity, 0)
  const feeValue = fee.trim() ? Number(fee.replace(/\D/g, '')) : zone?.feeUgx ?? null

  return (
    <ActionForm action={action} className="space-y-6">
      <input type="hidden" name="idempotencyKey" value={idem} />
      <section className="card space-y-4 p-5">
        <h2 className="font-sans text-[16px] font-bold">Items</h2>
        {rows.map((r, i) => {
          const v = variants.find((x) => x.id === r.variantId)
          return (
            <div key={r.key} className="flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <label htmlFor={`v-${r.key}`} className="field-label">Scent and size</label>
                <select
                  id={`v-${r.key}`}
                  name="variantId"
                  value={r.variantId}
                  onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, variantId: e.target.value } : x)))}
                  className="field-input"
                >
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — {ugx(v.priceUgx)} ({v.stockQty} in stock)
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-24">
                <label htmlFor={`q-${r.key}`} className="field-label">Qty</label>
                <input
                  id={`q-${r.key}`}
                  name="quantity"
                  type="number"
                  min={1}
                  max={v?.stockQty ?? 20}
                  value={r.quantity}
                  onChange={(e) => setRows(rows.map((x) => (x.key === r.key ? { ...x, quantity: Math.max(1, Number(e.target.value) || 1) } : x)))}
                  className="field-input"
                />
              </div>
              {rows.length > 1 && (
                <button type="button" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="inline-flex h-12 w-12 items-center justify-center rounded-full hover:bg-softblush" aria-label={`Remove item ${i + 1}`}>
                  <IconTrash size={18} />
                </button>
              )}
            </div>
          )
        })}
        <Button type="button" variant="ghost" size="sm" onClick={() => setRows([...rows, { key: Date.now(), variantId: variants[0]?.id ?? '', quantity: 1 }])}>
          <IconPlus size={18} /> Add another item
        </Button>
        {!variants.length && <p className="text-sm text-danger">No live, priced products to sell yet.</p>}
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-sans text-[16px] font-bold sm:col-span-2">Customer and delivery</h2>
        <div>
          <label htmlFor="name" className="field-label">Customer name</label>
          <input id="name" name="name" required className="field-input" maxLength={80} />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">Phone</label>
          <input id="phone" name="phone" required inputMode="tel" className="field-input" placeholder="0772 123 456" maxLength={20} />
        </div>
        <div>
          <label htmlFor="zoneId" className="field-label">Delivery zone</label>
          <select id="zoneId" name="zoneId" value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="field-input">
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name} — {z.feeUgx === null ? 'quote' : ugx(z.feeUgx)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="area" className="field-label">Area or landmark</label>
          <input id="area" name="area" required className="field-input" maxLength={160} />
        </div>
        <div>
          <label htmlFor="deliveryFee" className="field-label">Agreed delivery fee <span className="font-normal text-muted">(blank = zone fee)</span></label>
          <input id="deliveryFee" name="deliveryFee" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} className="field-input" placeholder={zone?.feeUgx != null ? String(zone.feeUgx) : 'Courier quote'} />
        </div>
        <div>
          <label htmlFor="notes" className="field-label">Notes <span className="font-normal text-muted">(optional)</span></label>
          <input id="notes" name="notes" className="field-input" maxLength={500} />
        </div>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-sans text-[16px] font-bold sm:col-span-2">Payment and status</h2>
        <div>
          <label htmlFor="paymentMethod" className="field-label">Payment method</label>
          <select id="paymentMethod" name="paymentMethod" className="field-input" defaultValue="CASH_ON_DELIVERY">
            <option value="CASH_ON_DELIVERY">Cash on delivery</option>
            <option value="MTN_MOMO">MTN MoMo</option>
            <option value="AIRTEL_MONEY">Airtel Money</option>
            <option value="CARD">Card</option>
          </select>
        </div>
        <div>
          <label htmlFor="paymentStatus" className="field-label">Already paid?</label>
          <select id="paymentStatus" name="paymentStatus" className="field-input" defaultValue="UNPAID">
            <option value="UNPAID">Not yet</option>
            <option value="PAID">Yes — money received</option>
          </select>
        </div>
        <div>
          <label htmlFor="initialStatus" className="field-label">Order status</label>
          <select id="initialStatus" name="initialStatus" className="field-input" defaultValue="CONFIRMED">
            <option value="CONFIRMED">Confirmed</option>
            <option value="PENDING">Received (waiting on customer)</option>
          </select>
        </div>
        <div>
          <label htmlFor="channel" className="field-label">Where did it come from?</label>
          <select id="channel" name="channel" className="field-input" defaultValue="WHATSAPP">
            <option value="WHATSAPP">WhatsApp / phone</option>
            <option value="YO_PLUG">Yo Plug</option>
          </select>
        </div>
        <label className="flex min-h-[44px] items-center gap-3 text-[15px] sm:col-span-2">
          <input type="checkbox" name="notify" className="h-5 w-5 accent-[#3B2418]" /> Send the customer a confirmation with their tracking link
        </label>
      </section>

      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="text-[16px]">
          Total: <strong>{ugx(subtotal + (feeValue ?? 0))}</strong>
          {feeValue === null && <span className="text-muted"> + courier fee</span>}
        </p>
        <Submit size="md">Log order and update stock</Submit>
      </div>
    </ActionForm>
  )
}
