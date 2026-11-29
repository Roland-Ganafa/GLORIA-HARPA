/** Server-side order arithmetic. All values are integer UGX. */

export type PricedLine = { unitPriceUgx: number; quantity: number }

export type Totals = {
  subtotalUgx: number
  deliveryFeeUgx: number | null // null = courier quote pending
  totalUgx: number // excludes a pending courier fee
  deliveryFeePending: boolean
}

export function computeTotals(lines: PricedLine[], deliveryFeeUgx: number | null): Totals {
  for (const l of lines) {
    if (!Number.isInteger(l.unitPriceUgx) || l.unitPriceUgx < 0) throw new Error('Invalid unit price')
    if (!Number.isInteger(l.quantity) || l.quantity < 1) throw new Error('Invalid quantity')
  }
  const subtotalUgx = lines.reduce((sum, l) => sum + l.unitPriceUgx * l.quantity, 0)
  const pending = deliveryFeeUgx === null
  return {
    subtotalUgx,
    deliveryFeeUgx,
    totalUgx: subtotalUgx + (deliveryFeeUgx ?? 0),
    deliveryFeePending: pending,
  }
}

export type MarginInput = { priceUgx: number | null; costUgx: number | null; packagingCostUgx: number | null }
export type Margin = {
  marginUgx: number | null
  marginPct: number | null
  missing: ('price' | 'cost' | 'packaging')[]
}

/** Gross margin = price − product cost − packaging. Missing values are reported, never assumed to be zero. */
export function variantMargin(v: MarginInput): Margin {
  const missing: Margin['missing'] = []
  if (v.priceUgx === null) missing.push('price')
  if (v.costUgx === null) missing.push('cost')
  if (v.packagingCostUgx === null) missing.push('packaging')
  if (missing.length || !v.priceUgx) return { marginUgx: null, marginPct: null, missing }
  const marginUgx = v.priceUgx - (v.costUgx as number) - (v.packagingCostUgx as number)
  return { marginUgx, marginPct: marginUgx / v.priceUgx, missing }
}

/** Unit cost snapshot stored on an order line (null if either cost is unknown). */
export function unitCost(v: { costUgx: number | null; packagingCostUgx: number | null }): number | null {
  if (v.costUgx === null || v.packagingCostUgx === null) return null
  return v.costUgx + v.packagingCostUgx
}

/** Parse a UGX amount typed by staff ("120,000", "120000", "UGX 120 000"). Empty -> null. */
export function parseUgx(input: FormDataEntryValue | string | null | undefined): number | null {
  if (input === null || input === undefined) return null
  const s = String(input).replace(/ugx/i, '').replace(/[,\s]/g, '').trim()
  if (s === '') return null
  if (!/^\d+$/.test(s)) throw new Error('Amounts must be whole Ugandan shillings')
  const n = Number(s)
  if (!Number.isSafeInteger(n) || n > 100_000_000) throw new Error('Amount is too large')
  return n
}
