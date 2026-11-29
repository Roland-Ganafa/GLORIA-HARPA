import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getCollectionCards, listMinis, listStoreProducts, stockText } from '@/lib/catalog'
import { ugx } from '@/lib/format'
import { ProductCard } from '@/components/store/ProductCard'
import { ButtonLink, EmptyState, Eyebrow } from '@/components/ui/primitives'
import { BottleArt } from '@/components/store/BottleArt'
import { IconArrowRight } from '@/components/ui/icons'

export const revalidate = 60

export async function generateMetadata({ params }: { params: { collection: string } }): Promise<Metadata> {
  const c = await db.collection.findUnique({ where: { slug: params.collection } })
  return { title: c ? `${c.name} collection` : 'Collection' }
}

export default async function CollectionPage({ params }: { params: { collection: string } }) {
  const collection = await db.collection.findFirst({ where: { slug: params.collection, isActive: true } })
  if (!collection) notFound()
  const [cards, products, minis] = await Promise.all([
    getCollectionCards(),
    listStoreProducts({ collectionId: collection.id }),
    collection.slug === 'mini-travel' ? listMinis() : Promise.resolve([]),
  ])
  const card = cards.find((c) => c.slug === collection.slug)

  return (
    <div className="container-shop pt-6">
      <Link href="/shop" className="inline-flex h-11 items-center text-sm font-semibold underline underline-offset-4">
        All scents
      </Link>
      {collection.eyebrow && <Eyebrow className="mt-2">{collection.eyebrow}</Eyebrow>}
      <h1 className="mt-1 text-[40px]">{collection.name}</h1>
      {collection.tagline && <p className="mt-1 text-[16px] text-mocha">{collection.tagline}</p>}
      {card?.fromUgx !== null && card?.fromUgx !== undefined && (
        <p className="mt-1 text-[15px] font-semibold">from {ugx(card.fromUgx)}</p>
      )}

      {collection.slug === 'mini-travel' && (
        <>
          <section aria-labelledby="minis-title" className="mt-8">
            <h2 id="minis-title" className="text-[28px]">15 ml minis</h2>
            <p className="mt-1 text-[15px] text-muted">Not sure yet? Start mini. Every scent comes in a pocket size.</p>
            {minis.length ? (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {minis.map(({ product, variant }) => (
                  <li key={variant.id}>
                    <Link
                      href={`/products/${product.slug}?size=${variant.id}`}
                      className="flex items-center gap-4 rounded-card border border-line bg-paper p-4 hover:shadow-soft"
                    >
                      <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-2xl bg-softblush">
                        <BottleArt size="sm" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-[20px] font-bold leading-tight">{product.name} mini</p>
                        <p className="text-sm text-muted">{product.scentFamilyLabel ?? product.collection.name} · 15 ml</p>
                        <p className="mt-1 text-[15px] font-semibold">
                          {ugx(variant.priceUgx)}
                          <span className="ml-2 text-sm font-normal text-muted">
                            {product.status === 'COMING_SOON' ? 'Coming soon' : stockText(variant.stockQty)}
                          </span>
                        </p>
                      </div>
                      <IconArrowRight className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="card mt-4 px-5 py-6 text-muted">Minis are on their way.</p>
            )}
          </section>
          <section aria-labelledby="sets-title" className="mt-10">
            <h2 id="sets-title" className="text-[28px]">Gift boxes and more</h2>
            <p className="mt-1 text-[15px] text-muted">Body mists are coming soon.</p>
          </section>
        </>
      )}

      <div className="mt-6">
        {products.length ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} index={i} priority={i < 2} />
              </li>
            ))}
          </ul>
        ) : (
          collection.slug !== 'mini-travel' && (
            <EmptyState title="Coming soon" action={<ButtonLink href="/waitlist">Join the waitlist</ButtonLink>}>
              This collection is being finalised.
            </EmptyState>
          )
        )}
      </div>
    </div>
  )
}
