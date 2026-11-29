import type { Prisma, ProductStatus, ScentFamily, VariantKind } from '@prisma/client'
import { db } from './db'

/** Customers see "Only N left" at or below this level. Admin reorder alerts use each variant's reorderLevel. */
export const CUSTOMER_LOW_STOCK = 3

export const productInclude = {
  collection: true,
  variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
  images: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ProductInclude

export type StoreProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>
export type StoreVariant = StoreProduct['variants'][number]

export const PUBLIC_STATUSES: ProductStatus[] = ['LIVE', 'COMING_SOON']

export type StockState = 'in_stock' | 'low' | 'sold_out'

export function stockState(qty: number): StockState {
  if (qty <= 0) return 'sold_out'
  if (qty <= CUSTOMER_LOW_STOCK) return 'low'
  return 'in_stock'
}

/** Stock is always described in words, never by colour alone. */
export function stockText(qty: number): string {
  const s = stockState(qty)
  if (s === 'sold_out') return 'Sold out'
  if (s === 'low') return `Only ${qty} left`
  return 'In stock'
}

export function isPurchasable(
  product: { status: ProductStatus },
  variant: { isActive: boolean; priceUgx: number | null; stockQty: number },
): boolean {
  return product.status === 'LIVE' && variant.isActive && variant.priceUgx !== null && variant.stockQty > 0
}

/**
 * Fragrances have a bottle, mini, gift box or body mist size. Products whose sizes are all OTHER
 * (e.g. the Glow Skincare range) are not scents: no "How it smells", no quiz, no bottle illustration.
 */
export function isScentProduct(p: { variants: { kind: VariantKind }[] }): boolean {
  return p.variants.some((v) => v.kind !== 'OTHER')
}

/** The price shown on a scent card: the full bottle if there is one, else the lowest priced size. */
export function cardVariant<V extends { kind: VariantKind; priceUgx: number | null }>(variants: V[]): V | null {
  const full = variants.find((v) => v.kind === 'FULL' && v.priceUgx !== null)
  if (full) return full
  const priced = variants.filter((v) => v.priceUgx !== null)
  return priced.sort((a, b) => (a.priceUgx ?? 0) - (b.priceUgx ?? 0))[0] ?? null
}

export type VibeFilter = 'all' | 'sweet' | 'fresh' | 'sensual'

/** Home page "Meet the scents" chips filter by vibe, not jargon. */
export function matchesVibe(p: { scentFamily: ScentFamily | null; vibeTags: string[] }, vibe: VibeFilter): boolean {
  if (vibe === 'all') return true
  const tags = p.vibeTags.map((t) => t.toLowerCase())
  if (vibe === 'sweet') return p.scentFamily === 'SWEET' || tags.includes('sweet')
  if (vibe === 'fresh') return p.scentFamily === 'FRESH' || tags.includes('fresh')
  return p.scentFamily === 'WARM_SPICY' || tags.includes('sensual')
}

export async function listStoreProducts(where: Prisma.ProductWhereInput = {}) {
  return db.product.findMany({
    where: { status: { in: PUBLIC_STATUSES }, ...where },
    include: productInclude,
    orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
  })
}

export async function getStoreProduct(slug: string) {
  return db.product.findFirst({ where: { slug, status: { in: PUBLIC_STATUSES } }, include: productInclude })
}

export type CollectionCard = {
  slug: string
  name: string
  eyebrow: string | null
  tagline: string | null
  fromUgx: number | null
}

/** Collections with their real "from" price, computed from the catalogue (never hard-coded). */
export async function getCollectionCards(): Promise<CollectionCard[]> {
  const [collections, products] = await Promise.all([
    db.collection.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    listStoreProducts(),
  ])
  return collections.map((c) => {
    let prices: number[]
    if (c.slug === 'mini-travel') {
      prices = products.flatMap((p) =>
        p.variants
          .filter((v) => v.priceUgx !== null && (v.kind === 'MINI' || p.collectionId === c.id))
          .map((v) => v.priceUgx as number),
      )
    } else {
      prices = products
        .filter((p) => p.collectionId === c.id)
        .map((p) => cardVariant(p.variants)?.priceUgx)
        .filter((x): x is number => typeof x === 'number')
    }
    return {
      slug: c.slug,
      name: c.name,
      eyebrow: c.eyebrow,
      tagline: c.tagline,
      fromUgx: prices.length ? Math.min(...prices) : null,
    }
  })
}

/** Every 15 ml mini that can be shown in the store, with its scent. */
export async function listMinis() {
  const products = await listStoreProducts({ variants: { some: { kind: 'MINI', isActive: true } } })
  return products.flatMap((p) =>
    p.variants.filter((v) => v.kind === 'MINI').map((v) => ({ product: p, variant: v })),
  )
}
