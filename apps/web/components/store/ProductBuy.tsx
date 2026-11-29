'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ugx, ugxShort, ugxSpoken } from '@/lib/format'
import { waLink, waMessages } from '@/lib/whatsapp'
import { IconCheck, IconWhatsApp } from '../ui/icons'
import { buttonClass } from '../ui/primitives'
import { bag, currentSource } from './bag-store'

export type BuyVariant = {
  id: string
  kind: string
  label: string
  sizeMl: number | null
  sizeConfirmed: boolean
  priceUgx: number | null
  priceConfirmed: boolean
  priceNote: string | null
  stockQty: number
  purchasable: boolean
  stockText: string
}

export function ProductBuy({
  product,
  variants,
  whatsappNumber,
  comingSoon,
  children,
}: {
  product: { name: string; slug: string }
  variants: BuyVariant[]
  whatsappNumber: string | null
  comingSoon: boolean
  children?: ReactNode
}) {
  const params = useSearchParams()
  const initial = useMemo(() => {
    const fromUrl = variants.find((v) => v.id === params.get('size'))
    return fromUrl ?? variants.find((v) => v.kind === 'FULL' && v.purchasable) ?? variants.find((v) => v.purchasable) ?? variants[0]
  }, [params, variants])
  const [selectedId, setSelectedId] = useState(initial?.id)
  const [added, setAdded] = useState(false)
  const [fromYoPlug, setFromYoPlug] = useState(false)
  useEffect(() => setFromYoPlug(currentSource() === 'yoplug'), [])
  useEffect(() => {
    if (!added) return
    const t = setTimeout(() => setAdded(false), 4000)
    return () => clearTimeout(t)
  }, [added])

  const v = variants.find((x) => x.id === selectedId) ?? variants[0]
  if (!v) return <>{children}</>

  // Non-fragrance sizes (e.g. "100 g", "250 ml") already carry the size in their label.
  const sizeHint = (x: BuyVariant) =>
    x.kind === 'OTHER'
      ? x.sizeConfirmed ? '' : 'Size to confirm'
      : x.kind === 'MINI' ? 'Pocket size' : x.sizeMl && x.sizeConfirmed ? `${x.sizeMl} ml` : 'Size to confirm'

  const addToBag = () => {
    if (!v.purchasable || v.priceUgx === null) return
    bag.add({
      variantId: v.id,
      quantity: 1,
      snapshot: { productName: product.name, productSlug: product.slug, variantLabel: v.label, priceUgx: v.priceUgx, kind: v.kind },
    })
    setAdded(true)
  }

  const waHref = waLink(whatsappNumber, waMessages.product(product.name, v.label, v.priceUgx))

  return (
    <>
      {fromYoPlug && (
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-softblush px-3 py-1 text-[13px] font-semibold">
          <IconCheck size={16} /> Found on Yo Plug
        </p>
      )}

      {variants.length > 1 && (
        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-semibold">Choose your size</legend>
          <div className="grid grid-cols-2 gap-3">
            {variants.map((x) => {
              const selected = x.id === v.id
              return (
                <label
                  key={x.id}
                  className={`relative flex min-h-[64px] cursor-pointer flex-col justify-center rounded-2xl border px-4 py-2.5 transition-colors ${
                    selected ? 'border-mocha bg-softblush ring-1 ring-mocha' : 'border-line bg-paper hover:border-mocha'
                  }`}
                >
                  <input
                    type="radio"
                    name="size"
                    value={x.id}
                    checked={selected}
                    onChange={() => setSelectedId(x.id)}
                    className="sr-only"
                  />
                  <span className="text-[15px] font-semibold">{x.label}</span>
                  <span className="text-[13px] text-muted">{sizeHint(x)}</span>
                  {selected && <IconCheck size={18} className="absolute right-3 top-3" />}
                </label>
              )
            })}
          </div>
        </fieldset>
      )}

      <div className="mt-4" aria-live="polite">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[28px] font-bold tracking-tight">{ugx(v.priceUgx)}</span>
          {v.priceNote && <span className="text-sm text-muted">{v.priceNote}</span>}
        </p>
        <p className="mt-1 text-sm text-muted">
          {comingSoon ? 'Coming soon' : v.stockText}
          {!v.priceConfirmed && v.priceUgx !== null && ' · Launch price, to be confirmed'}
        </p>
      </div>

      {children}

      {/* Sticky buy bar: Add to bag + WhatsApp, always in reach */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 backdrop-blur md:static md:mt-8 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto flex max-w-shop items-center gap-3 px-4 py-3 md:px-0">
          {comingSoon ? (
            <Link href="/waitlist" className={buttonClass('primary', 'lg', 'flex-1')}>
              Join the waitlist
            </Link>
          ) : (
            <button
              type="button"
              onClick={addToBag}
              disabled={!v.purchasable}
              className={buttonClass('primary', 'lg', 'flex-1')}
              aria-label={
                v.purchasable && v.priceUgx !== null
                  ? `Add ${product.name}, ${v.label}, ${ugxSpoken(v.priceUgx)}, to bag`
                  : `${product.name}, ${v.label}: ${v.stockText}`
              }
            >
              {v.purchasable && v.priceUgx !== null ? `Add to bag · ${ugxShort(v.priceUgx)}` : v.stockText}
            </button>
          )}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-blush text-mocha hover:bg-[#efb7bf]"
            aria-label={`Order ${product.name}, ${v.label} on WhatsApp`}
          >
            <IconWhatsApp size={24} />
          </a>
        </div>
        <div role="status" aria-live="polite" className="px-4 md:px-0">
          {added && (
            <div className="mx-auto mb-3 flex max-w-shop items-center justify-between gap-3 rounded-2xl bg-mocha px-4 py-3 text-cream on-dark">
              <span className="flex items-center gap-2 text-[15px]">
                <IconCheck size={18} /> Added to your bag
              </span>
              <Link href="/bag" className="inline-flex h-11 items-center rounded-full bg-blush px-4 text-sm font-semibold text-mocha">
                View bag
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
