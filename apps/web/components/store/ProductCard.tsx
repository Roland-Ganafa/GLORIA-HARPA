import Link from 'next/link'
import { ugx, ugxSpoken } from '@/lib/format'
import { cardVariant, isScentProduct, type StoreProduct } from '@/lib/catalog'
import { Badge } from '../ui/primitives'
import { ProductVisual, toneFor } from './ProductVisual'

export function ProductCard({ product, index, priority = false }: { product: StoreProduct; index: number; priority?: boolean }) {
  const v = cardVariant(product.variants)
  const comingSoon = product.status === 'COMING_SOON'
  const soldOut = !comingSoon && product.variants.length > 0 && product.variants.every((x) => x.stockQty <= 0)
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col rounded-card focus-visible:outline-offset-4"
      aria-label={`${product.name}, ${product.collection.name} collection${v ? `, from ${ugxSpoken(v.priceUgx)}` : ''}${comingSoon ? ', coming soon' : ''}${soldOut ? ', sold out' : ''}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-line/60 transition-shadow group-hover:shadow-soft">
        <ProductVisual name={product.name} image={product.images[0]} tone={toneFor(index)} priority={priority} scent={isScentProduct(product)} />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.badge && <Badge tone={index % 4 === 0 ? 'blush' : 'dark'}>{product.badge}</Badge>}
          {comingSoon && <Badge tone="outline">Coming soon</Badge>}
          {soldOut && <Badge tone="outline">Sold out</Badge>}
        </div>
      </div>
      <div className="px-1 pt-3" aria-hidden="true">
        <p className="eyebrow">{product.collection.name}</p>
        <p className="mt-0.5 font-serif text-[22px] font-bold leading-tight">{product.name}</p>
        {product.scentFamilyLabel && <p className="mt-0.5 text-sm text-muted">{product.scentFamilyLabel}</p>}
        {v && <p className="mt-1 text-[15px] font-semibold">from {ugx(v.priceUgx)}</p>}
      </div>
    </Link>
  )
}
