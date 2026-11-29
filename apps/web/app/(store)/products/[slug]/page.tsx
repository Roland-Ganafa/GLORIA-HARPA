import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getStoreProduct, isPurchasable, isScentProduct, stockText } from '@/lib/catalog'
import { ugx } from '@/lib/format'
import { familyLabel, strengthLabel, strengthLevel } from '@/lib/labels'
import { getWhatsAppNumber } from '@/lib/settings'
import { Gallery } from '@/components/store/Gallery'
import { YoPlugLogo } from '@/components/ui/YoPlugLogo'
import { ProductBuy, type BuyVariant } from '@/components/store/ProductBuy'
import { Badge, Eyebrow, Tag } from '@/components/ui/primitives'
import { IconArrowRight, IconChevronLeft, IconPhone, IconShield, IconTruck } from '@/components/ui/icons'

export const revalidate = 60

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getStoreProduct(params.slug)
  if (!p) return { title: 'Scent not found' }
  return {
    title: p.name,
    description: p.moodLine ?? `${p.name} from the Gloria Harpa ${p.collection.name} collection.`,
  }
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getStoreProduct(params.slug)
  if (!product) notFound()
  if (product.variants.length && product.variants.every((v) => v.kind === 'GIFT_BOX')) redirect('/gifts')

  const [wa, zones, giftBox] = await Promise.all([
    getWhatsAppNumber(),
    db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.productVariant.findFirst({
      where: { kind: 'GIFT_BOX', isActive: true, product: { status: { in: ['LIVE', 'COMING_SOON'] } } },
      orderBy: { priceUgx: 'asc' },
    }),
  ])
  const kampalaFrom = zones.filter((z) => z.feeUgx !== null).map((z) => z.feeUgx as number)
  const comingSoon = product.status === 'COMING_SOON'

  const variants: BuyVariant[] = product.variants.map((v) => ({
    id: v.id,
    kind: v.kind,
    label: v.label,
    sizeMl: v.sizeMl,
    sizeConfirmed: v.sizeConfirmed,
    priceUgx: v.priceUgx,
    priceConfirmed: v.priceConfirmed,
    priceNote: v.priceNote,
    stockQty: v.stockQty,
    purchasable: isPurchasable(product, v),
    stockText: stockText(v.stockQty),
  }))

  const tags = [
    ...(product.scentFamilyLabel ? product.scentFamilyLabel.split('+').map((s) => s.trim()).map((s) => s.charAt(0).toUpperCase() + s.slice(1)) : []),
    ...(product.occasionTags.length ? [product.occasionTags.join(' · ')] : []),
  ].filter(Boolean)

  const level = product.strength ? strengthLevel[product.strength] : 0
  const scent = isScentProduct(product)

  return (
    <div className="pb-6 md:pb-10">
      <div className="container-shop pt-2 md:pt-6">
        <Link href="/shop" className="inline-flex h-11 items-center gap-1 text-sm font-semibold md:hidden">
          <IconChevronLeft size={18} /> Shop
        </Link>
      </div>
      <div className="mx-auto grid max-w-shop gap-6 md:grid-cols-2 md:gap-10 md:px-6">
        <div className="md:sticky md:top-24 md:self-start">
          <Gallery
            name={product.name}
            images={product.images}
            badge={product.badge}
            scent={scent}
            video={product.videoUrl ? { url: product.videoUrl, captionsUrl: product.videoCaptionsUrl, posterUrl: product.videoPosterUrl } : null}
          />
        </div>

        <div className="px-4 md:px-0">
          <Eyebrow>{product.collection.name} collection</Eyebrow>
          <h1 className="mt-1 text-[44px] md:text-[56px]">{product.name}</h1>
          {product.moodLine && <p className="mt-2 font-serif text-[20px] italic leading-snug text-mocha">{product.moodLine}</p>}
          {tags.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Scent and occasion">
              {tags.map((t) => (
                <li key={t}>
                  <Tag>{t}</Tag>
                </li>
              ))}
            </ul>
          )}
          {comingSoon && (
            <p className="mt-4">
              <Badge tone="outline">Coming soon</Badge>
            </p>
          )}

          <Suspense fallback={<div className="mt-5 h-40" />}>
            <ProductBuy
              product={{ name: product.name, slug: product.slug }}
              variants={variants}
              whatsappNumber={wa}
              comingSoon={comingSoon}
            >
              {/* About it — non-fragrance products (e.g. Glow Skincare) */}
              {!scent && product.description && (
                <section aria-labelledby="about-title" className="mt-6 rounded-card bg-softblush p-5">
                  <h2 id="about-title" className="text-[24px]">About it</h2>
                  <p className="mt-2 whitespace-pre-line text-[15px]">{product.description}</p>
                </section>
              )}

              {/* How it smells */}
              {scent && (
              <section aria-labelledby="smell-title" className="mt-6 rounded-card bg-softblush p-5">
                <h2 id="smell-title" className="text-[24px]">How it smells</h2>
                <dl className="mt-3 divide-y divide-line/70 text-[15px]">
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted">Scent family</dt>
                    <dd className="text-right font-semibold">
                      {product.scentFamilyLabel ?? (product.scentFamily ? familyLabel[product.scentFamily] : 'To be confirmed')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted">Full notes</dt>
                    <dd className="text-right font-semibold">
                      {product.notesConfirmed && product.notes ? product.notes : 'Shared after sample testing'}
                    </dd>
                  </div>
                  <div className="py-2">
                    <div className="flex justify-between gap-4">
                      <dt className="text-muted">Strength</dt>
                      <dd className="font-semibold">{product.strength ? strengthLabel[product.strength] : 'To be confirmed'}</dd>
                    </div>
                    {product.strength && (
                      <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
                        {[1, 2, 3].map((n) => (
                          <span key={n} className={`h-1.5 rounded-full ${n <= level ? 'bg-mocha' : 'bg-line'}`} />
                        ))}
                      </div>
                    )}
                  </div>
                </dl>
                {product.madeFor && (
                  <p className="mt-3 text-[15px]">
                    <strong>Made for:</strong> {product.madeFor}
                  </p>
                )}
              </section>
              )}

              {/* Delivery, payment, packaging */}
              <section aria-label="Delivery, payment and packaging" className="card mt-4 space-y-3 p-5 text-[15px]">
                <p className="flex gap-3">
                  <IconTruck className="mt-0.5 shrink-0" size={20} />
                  <span>
                    <strong>Kampala delivery</strong>
                    {kampalaFrom.length ? <> from {ugx(Math.min(...kampalaFrom))}</> : null}. Upcountry by courier. Fee shown before you pay.{' '}
                    <Link href="/delivery" className="underline underline-offset-2">Zones and fees</Link>
                  </span>
                </p>
                <p className="flex gap-3">
                  <IconPhone className="mt-0.5 shrink-0" size={20} />
                  <span>
                    <strong>Pay your way:</strong> MTN MoMo, Airtel Money, card, or cash on delivery in Kampala.
                  </span>
                </p>
                <p className="flex gap-3">
                  <IconShield className="mt-0.5 shrink-0" size={20} />
                  <span>
                    {scent ? (
                      <>
                        <strong>Sealed and packed</strong> in the Gloria Harpa gift box with ribbon.
                      </>
                    ) : (
                      <>
                        <strong>Sealed and packed</strong> with care.
                      </>
                    )}
                  </span>
                </p>
              </section>

              {/* Make it a set */}
              {scent && giftBox && (
                <section aria-labelledby="set-title" className="mt-6">
                  <h2 id="set-title" className="text-[24px]">Make it a set</h2>
                  <Link href="/gifts" className="on-dark mt-3 flex items-center gap-4 rounded-card bg-mocha p-4 text-cream">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blush text-mocha font-serif text-lg font-bold" aria-hidden="true">
                      3×
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">Gift Box · 3 minis</span>
                      <span className="block text-sm text-cream/90">Pick any three scents</span>
                      {giftBox.priceUgx !== null && <span className="block text-sm font-semibold">from {ugx(giftBox.priceUgx)}</span>}
                    </span>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blush text-mocha">
                      <IconArrowRight size={18} />
                    </span>
                  </Link>
                </section>
              )}

              {product.yoPlugListed && (
                <p className="mt-5 flex items-center justify-center gap-2 text-sm text-muted">
                  Also listed on <YoPlugLogo height={26} />
                </p>
              )}
            </ProductBuy>
          </Suspense>
        </div>
      </div>
    </div>
  )
}
