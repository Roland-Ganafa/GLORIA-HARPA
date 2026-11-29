'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ugx } from '@/lib/format'
import { waLink, waOrderMessage } from '@/lib/whatsapp'
import { IconWhatsApp } from '../ui/icons'
import { Alert, Button, ButtonLink, EmptyState, buttonClass } from '../ui/primitives'
import { bag, currentSource } from './bag-store'
import { useValidatedBag } from './useValidatedBag'

type Zone = { id: string; name: string; description: string | null; feeUgx: number | null; allowsCashOnDelivery: boolean }
type Method = { method: string; label: string; description: string | null; available: boolean }

const IDEM_KEY = 'gh_checkout_key'

function idempotencyKey(): string {
  try {
    const existing = sessionStorage.getItem(IDEM_KEY)
    if (existing) return existing
    const k = crypto.randomUUID()
    sessionStorage.setItem(IDEM_KEY, k)
    return k
  } catch {
    return crypto.randomUUID()
  }
}

export function CheckoutForm({
  zones,
  methods,
  whatsappNumber,
  testMode,
}: {
  zones: Zone[]
  methods: Method[]
  whatsappNumber: string | null
  testMode: boolean
}) {
  const router = useRouter()
  const { lines, subtotal, count, ready, hasProblems } = useValidatedBag()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? '')
  const [area, setArea] = useState('')
  const firstAvailable = methods.find((m) => m.available)?.method ?? ''
  const [method, setMethod] = useState(firstAvailable)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLDivElement>(null)
  const clear = (k: string) => setErrors((e) => (k in e ? Object.fromEntries(Object.entries(e).filter(([x]) => x !== k)) : e))

  const zone = zones.find((z) => z.id === zoneId)
  const feePending = zone ? zone.feeUgx === null : false
  const total = subtotal + (zone?.feeUgx ?? 0)

  const methodAllowed = (m: Method) => m.available && (m.method !== 'CASH_ON_DELIVERY' || !!zone?.allowsCashOnDelivery)
  useEffect(() => {
    const current = methods.find((m) => m.method === method)
    if (!current || !methodAllowed(current)) {
      setMethod(methods.find((m) => methodAllowed(m))?.method ?? '')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneId])

  const methodLabel = methods.find((m) => m.method === method)?.label ?? ''

  const waHref = useMemo(
    () =>
      waLink(
        whatsappNumber,
        waOrderMessage({
          customerName: name || '(your name)',
          customerPhone: phone || '(your phone)',
          zoneName: zone?.name ?? '',
          area: area || '(area or landmark)',
          subtotalUgx: subtotal,
          deliveryFeeUgx: zone?.feeUgx ?? null,
          paymentLabel: methodLabel || undefined,
          lines: lines.map((l) => ({
            productName: l.snapshot.productName,
            variantLabel: l.snapshot.variantLabel,
            quantity: l.quantity,
            unitPriceUgx: l.snapshot.priceUgx,
            giftSelection: l.giftSelectionNames,
            giftNote: l.giftNote,
          })),
        }),
      ),
    [whatsappNumber, name, phone, zone, area, subtotal, methodLabel, lines],
  )

  function validate() {
    const e: Record<string, string> = {}
    if (name.trim().length < 2) e.name = 'Please enter your name.'
    const digits = phone.replace(/[\s\-().]/g, '')
    if (!/^(\+?256|0)?7\d{8}$/.test(digits)) e.phone = 'Enter a Ugandan mobile number, e.g. 0772 123 456.'
    if (!zoneId) e.zone = 'Choose where we should deliver.'
    if (area.trim().length < 2) e.area = 'Tell us the area or a landmark.'
    if (!method) e.method = 'Choose how you want to pay.'
    setErrors(e)
    return e
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    setFormError(null)
    const e = validate()
    if (Object.keys(e).length) {
      setTimeout(() => document.getElementById(`f-${Object.keys(e)[0]}`)?.focus(), 0)
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone,
          zoneId,
          area: area.trim(),
          paymentMethod: method,
          source: currentSource(),
          idempotencyKey: idempotencyKey(),
          items: lines.map((l) => ({
            variantId: l.variantId,
            quantity: l.quantity,
            giftSelection: l.giftSelection,
            giftNote: l.giftNote,
          })),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setFormError(json?.error?.message ?? 'We could not place your order. Please try again.')
        // The server rejected it, so no order exists: the next attempt gets a fresh key.
        // (On a network failure we keep the key, so a retry can't create a duplicate.)
        sessionStorage.removeItem(IDEM_KEY)
        setTimeout(() => errorRef.current?.focus(), 0)
        return
      }
      bag.clear()
      sessionStorage.removeItem(IDEM_KEY)
      router.push(`/track/${json.trackingToken}?new=1`)
    } catch {
      setFormError("You seem to be offline. Your order hasn't been placed — check your connection and try again.")
      setTimeout(() => errorRef.current?.focus(), 0)
    } finally {
      setSubmitting(false)
    }
  }

  if (ready && !lines.length) {
    return (
      <div className="mt-6">
        <EmptyState title="Your bag is empty" action={<ButtonLink href="/shop">Shop all</ButtonLink>} />
      </div>
    )
  }

  const submitLabel = feePending
    ? 'Place order · we confirm the courier fee'
    : method === 'CASH_ON_DELIVERY'
      ? `Place order · pay ${ugx(total)} on delivery`
      : `Pay ${ugx(total)} with ${method === 'MTN_MOMO' ? 'MoMo' : methodLabel || '…'}`

  const fieldClass = (k: string) => `field-input ${errors[k] ? 'border-danger' : ''}`

  return (
    <form onSubmit={submit} noValidate className="mt-6 grid gap-8 md:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {/* Bag summary */}
        <section aria-labelledby="sum-title" className="rounded-card bg-softblush p-5">
          <div className="flex items-center justify-between">
            <h2 id="sum-title" className="font-sans text-[16px] font-bold">Your bag ({count})</h2>
            <Link href="/bag" className="inline-flex h-11 items-center text-sm font-semibold underline underline-offset-4">Edit</Link>
          </div>
          <ul className="mt-1 space-y-1.5 text-[15px]">
            {lines.map((l) => (
              <li key={l.key} className="flex justify-between gap-3">
                <span>
                  {l.snapshot.productName} · {l.snapshot.variantLabel}
                  {l.quantity > 1 ? ` × ${l.quantity}` : ''}
                  {l.problem && <span className="block text-sm font-semibold text-danger">{l.problem}</span>}
                </span>
                <span className="shrink-0 font-semibold">{ugx(l.snapshot.priceUgx * l.quantity)}</span>
              </li>
            ))}
          </ul>
        </section>

        <div>
          <label htmlFor="f-name" className="field-label">Your name</label>
          <input id="f-name" className={fieldClass('name')} value={name} onChange={(e) => { setName(e.target.value); clear('name') }} autoComplete="name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'e-name' : undefined} maxLength={80} />
          {errors.name && <p id="e-name" className="field-error">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="f-phone" className="field-label">Phone number (for delivery and MoMo)</label>
          <input id="f-phone" className={fieldClass('phone')} value={phone} onChange={(e) => { setPhone(e.target.value); clear('phone') }} inputMode="tel" autoComplete="tel" placeholder="+256 7XX XXX XXX" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'e-phone' : undefined} maxLength={20} />
          {errors.phone && <p id="e-phone" className="field-error">{errors.phone}</p>}
        </div>

        <fieldset>
          <legend className="field-label">Where should we deliver?</legend>
          <div className="space-y-2.5" id="f-zone" tabIndex={-1}>
            {zones.map((z) => (
              <label key={z.id} className={`flex min-h-[60px] cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 ${zoneId === z.id ? 'border-mocha bg-softblush ring-1 ring-mocha' : 'border-line bg-paper'}`}>
                <input type="radio" name="zone" value={z.id} checked={zoneId === z.id} onChange={() => { setZoneId(z.id); clear('zone') }} className="h-5 w-5 accent-[#3B2418]" />
                <span className="flex-1">
                  <span className="block font-semibold">{z.name}</span>
                  {z.description && <span className="block text-sm text-muted">{z.description}</span>}
                </span>
                <span className="font-semibold">{z.feeUgx === null ? 'Quote' : ugx(z.feeUgx)}</span>
              </label>
            ))}
          </div>
          {errors.zone && <p className="field-error">{errors.zone}</p>}
        </fieldset>

        <div>
          <label htmlFor="f-area" className="field-label">Area or landmark</label>
          <input id="f-area" className={fieldClass('area')} value={area} onChange={(e) => { setArea(e.target.value); clear('area') }} placeholder="e.g. Ntinda, near Capital Shoppers" autoComplete="address-level3" aria-invalid={!!errors.area} aria-describedby={errors.area ? 'e-area' : undefined} maxLength={160} />
          {errors.area && <p id="e-area" className="field-error">{errors.area}</p>}
        </div>

        <fieldset>
          <legend className="field-label">How do you want to pay?</legend>
          {testMode && <Alert tone="warning" className="mb-3">Test mode: no real money moves. Payments are simulated.</Alert>}
          <div className="space-y-2.5" id="f-method" tabIndex={-1}>
            {methods.map((m) => {
              const allowed = methodAllowed(m)
              const why = !m.available
                ? 'Coming soon — not available yet'
                : m.method === 'CASH_ON_DELIVERY' && !zone?.allowsCashOnDelivery
                  ? 'Kampala only'
                  : m.description
              return (
                <label
                  key={m.method}
                  className={`flex min-h-[60px] items-center gap-3 rounded-2xl border px-4 py-3 ${
                    !allowed ? 'cursor-not-allowed border-line bg-paper opacity-60' : method === m.method ? 'cursor-pointer border-mocha bg-softblush ring-1 ring-mocha' : 'cursor-pointer border-line bg-paper'
                  }`}
                >
                  <input type="radio" name="method" value={m.method} checked={method === m.method} disabled={!allowed} onChange={() => { setMethod(m.method); clear('method') }} className="h-5 w-5 accent-[#3B2418]" />
                  <span>
                    <span className="block font-semibold">{m.label}</span>
                    {why && <span className="block text-sm text-muted">{why}</span>}
                  </span>
                </label>
              )
            })}
          </div>
          {errors.method && <p className="field-error">{errors.method}</p>}
          {!methods.some(methodAllowed) && (
            <Alert tone="info" className="mt-3">No payment method is available for this area yet. Send your order on WhatsApp and we&apos;ll sort it out.</Alert>
          )}
        </fieldset>
      </div>

      <aside className="md:sticky md:top-24 md:self-start">
        <div className="card p-5">
          <dl className="space-y-1.5 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{ugx(subtotal)}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery{zone ? ` · ${zone.name}` : ''}</dt>
              <dd>{feePending ? 'Confirmed on WhatsApp' : ugx(zone?.feeUgx ?? 0)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-[18px] font-bold">
              <dt>Total</dt>
              <dd>{ugx(total)}{feePending ? ' + courier' : ''}</dd>
            </div>
          </dl>
          {feePending && <p className="mt-2 text-sm text-muted">We&apos;ll confirm the courier fee with you before you pay it.</p>}

          <div ref={errorRef} tabIndex={-1} className="outline-none">
            {formError && <Alert tone="error" className="mt-4">{formError}</Alert>}
            {Object.keys(errors).length > 0 && !formError && (
              <Alert tone="error" className="mt-4">Please check the highlighted details.</Alert>
            )}
          </div>

          <Button type="submit" size="lg" className="mt-4 !h-auto min-h-[56px] w-full py-3 text-center leading-snug" disabled={submitting || !ready || hasProblems || !lines.length || !method}>
            {submitting ? 'Placing your order…' : submitLabel}
          </Button>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'md', 'mt-3 !h-auto min-h-[48px] w-full py-2.5 text-center leading-snug')}>
            <IconWhatsApp size={20} /> Send this order on WhatsApp instead
          </a>
          <p className="mt-3 text-center text-[13px] text-muted">No account needed. We&apos;ll text you a link to track your order.</p>
        </div>
      </aside>
    </form>
  )
}
