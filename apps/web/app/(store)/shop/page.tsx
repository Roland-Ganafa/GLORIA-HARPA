import Link from 'next/link'
import type { Metadata } from 'next'
import { getCollectionCards, listStoreProducts } from '@/lib/catalog'
import { ugx } from '@/lib/format'
import { ProductCard } from '@/components/store/ProductCard'
import { EmptyState, ButtonLink } from '@/components/ui/primitives'

export const revalidate = 60
export const metadata: Metadata = { title: 'Shop all scents' }

export default async function ShopPage() {
  const [collections, products] = await Promise.all([getCollectionCards(), listStoreProducts()])
  return (
    <div className="container-shop pt-6">
      <h1 className="text-[40px]">Shop</h1>
      <p className="mt-1 text-[15px] text-muted">Every scent, every budget. Mood first, notes second.</p>

      <nav aria-label="Collections" className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4">
        <span aria-current="page" className="inline-flex h-11 shrink-0 items-center rounded-full border border-mocha bg-mocha px-5 text-[15px] font-medium text-cream">
          All
        </span>
        {collections.map((c) => (
          <Link
            key={c.slug}
            href={`/shop/${c.slug}`}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-softblush px-5 text-[15px] font-medium hover:border-mocha"
          >
            {c.name}
            {c.fromUgx !== null && <span className="text-[13px] text-muted">· from {ugx(c.fromUgx)}</span>}
          </Link>
        ))}
      </nav>

      <div className="mt-7">
        {products.length ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} index={i} priority={i < 2} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Our scents are almost here" action={<ButtonLink href="/waitlist">Join the waitlist</ButtonLink>}>
            Be the first to know when Gloria Harpa launches.
          </EmptyState>
        )}
      </div>
    </div>
  )
}
