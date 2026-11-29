/**
 * Normalise a Ugandan mobile number to +2567XXXXXXXX.
 * Accepts 07XXXXXXXX, 7XXXXXXXX, 2567XXXXXXXX, +256 7XX XXX XXX (spaces, dashes, dots ignored).
 * Returns null when it isn't a valid Ugandan mobile number.
 */
export function normalizeUgPhone(input: string | null | undefined): string | null {
  if (!input) return null
  const digits = input.replace(/[\s\-().]/g, '')
  let local: string | null = null
  if (/^\+2567\d{8}$/.test(digits)) local = digits.slice(4)
  else if (/^2567\d{8}$/.test(digits)) local = digits.slice(3)
  else if (/^07\d{8}$/.test(digits)) local = digits.slice(1)
  else if (/^7\d{8}$/.test(digits)) local = digits
  if (!local) return null
  return `+256${local}`
}

/** "+256 772 123 456" */
export function displayPhone(normalized: string): string {
  const m = normalized.match(/^\+256(\d{3})(\d{3})(\d{3})$/)
  return m ? `+256 ${m[1]} ${m[2]} ${m[3]}` : normalized
}

/** Digits only, for wa.me links: "256772123456". */
export function waDigits(phone: string): string {
  return phone.replace(/\D/g, '')
}
