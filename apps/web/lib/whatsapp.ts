import { ugx } from './format'

/**
 * Builds a WhatsApp click-to-chat link. With no business number configured yet,
 * WhatsApp opens and lets the customer pick the chat — the message is still pre-filled.
 */
export function waLink(number: string | null, text: string): string {
  const base = number ? `https://wa.me/${number}` : 'https://wa.me/'
  return `${base}?text=${encodeURIComponent(text)}`
}

export const waMessages = {
  hello: () => 'Hi Gloria Harpa! I have a question.',
  product: (name: string, variantLabel?: string | null, priceUgx?: number | null) => {
    const size = variantLabel ? `, ${variantLabel}` : ''
    const price = priceUgx ? ` (${ugx(priceUgx)})` : ''
    return `Hi Gloria Harpa! I'd like ${name}${size}${price}.`
  },
  askProduct: (name: string) => `Hi Gloria Harpa! I have a question about ${name}.`,
  delivery: () => 'Hi Gloria Harpa! I have a question about delivery.',
  checkoutHelp: () => 'Hi Gloria Harpa! I need help with checkout.',
  orderHelp: (reference: string) => `Hi Gloria Harpa! I need help with my order ${reference}.`,
  reseller: () => 'Hi Gloria Harpa! I would like to know more about becoming a reseller.',
}

export type WaOrderLine = {
  productName: string
  variantLabel: string
  quantity: number
  unitPriceUgx: number
  giftSelection?: string[]
  giftNote?: string | null
}

export type WaOrder = {
  customerName: string
  customerPhone: string
  zoneName: string
  area: string
  lines: WaOrderLine[]
  subtotalUgx: number
  deliveryFeeUgx: number | null
  paymentLabel?: string
}

/** The structured order message used by "Send this order on WhatsApp instead". */
export function waOrderMessage(o: WaOrder): string {
  const lines = o.lines.map((l) => {
    let s = `• ${l.productName}, ${l.variantLabel} × ${l.quantity} — ${ugx(l.unitPriceUgx * l.quantity)}`
    if (l.giftSelection?.length) s += `\n   Minis: ${l.giftSelection.join(', ')}`
    if (l.giftNote) s += `\n   Gift note: "${l.giftNote}"`
    return s
  })
  const delivery = o.deliveryFeeUgx === null ? 'Courier quote (please confirm)' : ugx(o.deliveryFeeUgx)
  const total = o.subtotalUgx + (o.deliveryFeeUgx ?? 0)
  return [
    "Hi Gloria Harpa! I'd like to order:",
    ...lines,
    '',
    `Subtotal: ${ugx(o.subtotalUgx)}`,
    `Delivery (${o.zoneName}): ${delivery}`,
    `Total: ${ugx(total)}${o.deliveryFeeUgx === null ? ' + courier fee' : ''}`,
    '',
    `Name: ${o.customerName}`,
    `Phone: ${o.customerPhone}`,
    `Deliver to: ${o.area}, ${o.zoneName}`,
    ...(o.paymentLabel ? [`Payment: ${o.paymentLabel}`] : []),
  ].join('\n')
}
