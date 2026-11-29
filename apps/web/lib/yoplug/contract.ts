import type { ProductStatus, ScentFamily, VariantKind } from '@prisma/client'
import { familyLabel } from '../labels'
import { CUSTOMER_LOW_STOCK } from '../catalog'

/**
 * The product record Gloria Harpa shares with Yo Plug (design book page 11).
 * This is OUR data contract. The Yo Plug merchant API specification has not been provided,
 * so the transport (endpoints, auth, field names on their side) is not implemented.
 */
export type YoPlugProduct = {
  externalId: string
  name: string
  collection: string
  scentFamily: string | null
  vibeTags: string[]
  occasions: string[]
  priceFromUgx: number | null
  sizes: { label: string; sizeMl: number | null; priceUgx: number | null; stockStatus: YoPlugStock }[]
  stockStatus: YoPlugStock
  location: string
  deliversNationwide: boolean
  productUrl: string // deep link, tagged so orders are attributed to Yo Plug
  imageUrl: string | null
  status: 'live' | 'coming_soon'
}

export type YoPlugStock = 'live' | 'low' | 'sold_out'

type SourceProduct = {
  id: string
  slug: string
  name: string
  status: ProductStatus
  scentFamily: ScentFamily | null
  scentFamilyLabel: string | null
  vibeTags: string[]
  occasionTags: string[]
  collection: { name: string }
  images: { url: string; isPlaceholder: boolean }[]
  variants: {
    label: string
    kind: VariantKind
    sizeMl: number | null
    priceUgx: number | null
    priceConfirmed: boolean
    stockQty: number
    isActive: boolean
  }[]
}

const stockOf = (qty: number): YoPlugStock => (qty <= 0 ? 'sold_out' : qty <= CUSTOMER_LOW_STOCK ? 'low' : 'live')

export function buildYoPlugProduct(p: SourceProduct, baseUrl: string, location = 'Kampala, Uganda'): YoPlugProduct {
  const variants = p.variants.filter((v) => v.isActive)
  const prices = variants.map((v) => v.priceUgx).filter((x): x is number => x !== null)
  const total = variants.reduce((s, v) => s + Math.max(0, v.stockQty), 0)
  const realImage = p.images.find((i) => !i.isPlaceholder)
  return {
    externalId: p.id,
    name: p.name,
    collection: p.collection.name,
    scentFamily: p.scentFamilyLabel ?? (p.scentFamily ? familyLabel[p.scentFamily] : null),
    vibeTags: p.vibeTags,
    occasions: p.occasionTags,
    priceFromUgx: prices.length ? Math.min(...prices) : null,
    sizes: variants.map((v) => ({ label: v.label, sizeMl: v.sizeMl, priceUgx: v.priceUgx, stockStatus: stockOf(v.stockQty) })),
    stockStatus: stockOf(total),
    location,
    deliversNationwide: true,
    productUrl: `${baseUrl}/products/${p.slug}?ref=yoplug&utm_source=yoplug`,
    imageUrl: realImage?.url ? (realImage.url.startsWith('http') ? realImage.url : `${baseUrl}${realImage.url}`) : null,
    status: p.status === 'LIVE' ? 'live' : 'coming_soon',
  }
}

/** What stops a product from being listed well on Yo Plug. Empty array = ready. */
export function yoPlugIssues(p: SourceProduct): string[] {
  const issues: string[] = []
  const active = p.variants.filter((v) => v.isActive)
  if (p.status === 'DRAFT') issues.push('Product is a draft')
  if (!active.length) issues.push('No active sizes')
  if (active.some((v) => v.priceUgx === null)) issues.push('A size has no price')
  if (active.some((v) => v.priceUgx !== null && !v.priceConfirmed)) issues.push('Price not confirmed')
  if (!p.scentFamily && !p.scentFamilyLabel && active.some((v) => v.kind !== 'GIFT_BOX' && v.kind !== 'OTHER')) issues.push('No scent family')
  if (!p.images.some((i) => !i.isPlaceholder)) issues.push('No real product photo')
  if (!p.vibeTags.length) issues.push('No vibe tags')
  if (!p.occasionTags.length) issues.push('No occasion tags')
  return issues
}
