'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ugx } from '@/lib/format'
import { IconCheck, IconMinus, IconPlus } from '../ui/icons'
import { Alert, Button } from '../ui/primitives'
import { BottleArt } from './BottleArt'
import { bag } from './bag-store'

type Mini = { variantId: string; productName: string; family: string | null; available: boolean; stockText: string }

export function GiftBuilder({
  box,
  minis,
}: {
  box: { variantId: string; productName: string; label: string; priceUgx: number; purchasable: boolean; slug: string }
  minis: Mini[]
}) {
  const [picks, setPicks] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [added, setAdded] = useState(false)
  const full = picks.length === 3
  const countOf = (id: string) => picks.filter((p) => p === id).length

  const add = (id: string) => !full && setPicks([...picks, id])
  const removeOne = (id: string) => {
    const i = picks.lastIndexOf(id)
    if (i >= 0) setPicks(picks.filter((_, idx) => idx !== i))
  }

  function addToBag() {
    if (!full || !box.purchasable) return
    const sorted = [...picks].sort()
    const names = sorted.map((id) => minis.find((m) => m.variantId === id)?.productName ?? 'Mini')
    bag.add({
      variantId: box.variantId,
      quantity: 1,
      giftSelection: sorted,
      giftSelectionNames: names,
      giftNote: note.trim() || undefined,
      snapshot: { productName: box.productName, productSlug: box.slug, variantLabel: box.label, priceUgx: box.priceUgx, kind: 'GIFT_BOX' },
    })
    setAdded(true)
    setPicks([])
    setNote('')
  }

  return (
    <div>
      <fieldset>
        <legend className="text-[16px] font-semibold">
          Pick three minis <span className="font-normal text-muted">({picks.length} of 3 chosen)</span>
        </legend>
        <p className="text-sm text-muted">Pick the same scent twice if you love it.</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {minis.map((m) => {
            const n = countOf(m.variantId)
            return (
              <li key={m.variantId} className={`flex items-center gap-3 rounded-2xl border p-3 ${n ? 'border-mocha bg-softblush' : 'border-line bg-paper'}`}>
                <div className="flex h-16 w-12 items-center justify-center rounded-xl bg-blush/60"><BottleArt size="sm" /></div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{m.productName}</p>
                  <p className="text-sm text-muted">{m.available ? (m.family ?? '15 ml') : m.stockText}</p>
                </div>
                <div className="flex items-center" role="group" aria-label={`${m.productName} mini`}>
                  <button type="button" onClick={() => removeOne(m.variantId)} disabled={!n} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-blush disabled:opacity-30" aria-label={`Remove a ${m.productName} mini`}>
                    <IconMinus size={18} />
                  </button>
                  <span className="w-5 text-center font-semibold" aria-live="polite">{n}</span>
                  <button type="button" onClick={() => add(m.variantId)} disabled={full || !m.available} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-blush disabled:opacity-30" aria-label={`Add a ${m.productName} mini`}>
                    <IconPlus size={18} />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </fieldset>

      <div className="mt-5">
        <label htmlFor="gift-note" className="field-label">Gift note (optional)</label>
        <textarea id="gift-note" className="field-input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Happy birthday, Mum! Smell like a million." aria-describedby="gift-note-hint" />
        <p id="gift-note-hint" className="field-hint">{200 - note.length} characters left. We hand-write it on the card. Ribbon included.</p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button size="lg" onClick={addToBag} disabled={!full || !box.purchasable}>
          {box.purchasable ? `Add gift box · ${ugx(box.priceUgx)}` : 'Gift boxes coming soon'}
        </Button>
        {!full && box.purchasable && <p className="text-sm text-muted">Choose {3 - picks.length} more.</p>}
      </div>
      <div aria-live="polite">
        {added && (
          <Alert tone="success" className="mt-4">
            <span className="flex items-center gap-2"><IconCheck size={18} /> Gift box added. <Link href="/bag" className="font-semibold underline">View bag</Link></span>
          </Alert>
        )}
      </div>
    </div>
  )
}
