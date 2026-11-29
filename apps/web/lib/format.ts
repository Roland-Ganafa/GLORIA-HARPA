const nf = new Intl.NumberFormat('en-UG', { maximumFractionDigits: 0 })

/** "UGX 120,000" — prices are always written in full. */
export function ugx(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return 'Price to be confirmed'
  return `UGX ${nf.format(amount)}`
}

/** "120k" — compact form for tight buttons only (screen readers get the full amount). */
export function ugxShort(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) return `${amount / 1000}k`
  return nf.format(amount)
}

/** Spoken form for screen readers: "120,000 shillings". */
export function ugxSpoken(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return 'price to be confirmed'
  return `${nf.format(amount)} Ugandan shillings`
}

const TZ = 'Africa/Kampala'

export function dateTime(d: Date | string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(d))
}

export function dateOnly(d: Date | string): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(d),
  )
}

export function percent(x: number | null | undefined, digits = 0): string {
  if (x === null || x === undefined || Number.isNaN(x)) return '—'
  return `${(x * 100).toFixed(digits)}%`
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}
