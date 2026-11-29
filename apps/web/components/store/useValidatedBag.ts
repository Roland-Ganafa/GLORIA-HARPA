'use client'

import { useEffect, useMemo, useState } from 'react'
import { bag, useBag, type BagLine } from './bag-store'

export type LiveVariant = {
  variantId: string
  productName: string
  productSlug: string
  label: string
  kind: string
  priceUgx: number | null
  stockQty: number
  purchasable: boolean
  stockText: string
}

export type CheckedLine = BagLine & { problem: string | null; live: LiveVariant | null }

/** The bag, re-checked against the server's current prices and stock. */
export function useValidatedBag() {
  const lines = useBag()
  const [live, setLive] = useState<Record<string, LiveVariant> | null>(null)
  const [offline, setOffline] = useState(false)
  const signature = lines.map((l) => `${l.variantId}:${(l.giftSelection ?? []).join(',')}`).join('|')

  useEffect(() => {
    if (!lines.length) {
      setLive({})
      return
    }
    let cancelled = false
    fetch('/api/bag/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: lines.map((l) => ({ variantId: l.variantId, giftSelection: l.giftSelection })) }),
    })
      .then((r) => r.json())
      .then((json: { variants: LiveVariant[] }) => {
        if (cancelled) return
        const map: Record<string, LiveVariant> = {}
        json.variants.forEach((v) => (map[v.variantId] = v))
        setLive(map)
        setOffline(false)
        // Keep the snapshot fresh so the bag shows current prices.
        lines.forEach((l) => {
          const v = map[l.variantId]
          if (v && v.priceUgx !== null && v.priceUgx !== l.snapshot.priceUgx) bag.updateSnapshot(l.key, { priceUgx: v.priceUgx })
        })
      })
      .catch(() => !cancelled && setOffline(true))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature])

  const checked: CheckedLine[] = useMemo(
    () =>
      lines.map((l) => {
        if (!live) return { ...l, problem: null, live: null }
        const v = live[l.variantId]
        let problem: string | null = null
        if (!v || !v.purchasable) problem = v ? v.stockText : 'No longer available'
        else if (v.stockQty < l.quantity) problem = `Only ${v.stockQty} left`
        else if (l.giftSelection) {
          const bad = l.giftSelection.find((g) => !live[g]?.purchasable || (live[g]?.stockQty ?? 0) < l.quantity)
          if (bad) problem = `${live[bad]?.productName ?? 'A mini'} is not available right now`
        }
        return { ...l, problem, live: v ?? null }
      }),
    [lines, live],
  )

  const subtotal = checked.reduce((s, l) => s + l.snapshot.priceUgx * l.quantity, 0)
  const count = checked.reduce((s, l) => s + l.quantity, 0)
  return { lines: checked, subtotal, count, ready: live !== null, offline, hasProblems: checked.some((l) => l.problem) }
}
