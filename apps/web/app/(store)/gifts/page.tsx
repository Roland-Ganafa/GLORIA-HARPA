import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { isPurchasable, listMinis, stockText } from '@/lib/catalog'
import { ugx } from '@/lib/format'
import { GiftBuilder } from '@/components/store/GiftBuilder'
import { Badge, ButtonLink, EmptyState, Eyebrow } from '@/components/ui/primitives'

export const revalidate = 60
export const metadata: Metadata = { title: 'Gifts', description: 'Build a Gloria Harpa gift box: pick three minis, add a note, ribbon included.' }

export default async function GiftsPage() {
  const [boxVariant, minis] = await Promise.all([
    db.productVariant.findFirst({
      where: { kind: 'GIFT_BOX', isActive: true, product: { status: { in: ['LIVE', 'COMING_SOON'] } } },
      include: { product: true },
      orderBy: { sortOrder: 'asc' },
    }),
    listMinis(),
  ])

  return (
    <div className="container-shop pt-6">
      <Eyebrow>Gifts</Eyebrow>
      <h1 className="mt-1 text-[40px]">Make it a set</h1>
      <p className="mt-1 max-w-lg text-[16px]">For your mum, your bestie, or yourself. Sealed, boxed and tied with ribbon.</p>

      <section aria-labelledby="box-title" className="mt-8 grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <div className="on-dark rounded-card bg-mocha p-6 text-cream md:self-start">
          <Badge tone="blush">Gift box builder</Badge>
          <h2 id="box-title" className="mt-3 text-[32px]">Gift Box · 3 minis</h2>
          <p className="mt-2 text-[15px] text-cream/90">
            {boxVariant?.product.description ?? 'Pick any three scents.'}
          </p>
          {boxVariant?.priceUgx != null && <p className="mt-3 text-[18px] font-bold">from {ugx(boxVariant.priceUgx)}</p>}
          {boxVariant && !boxVariant.priceConfirmed && <p className="mt-1 text-sm text-cream/80">Launch price, to be confirmed</p>}
        </div>
        <div>
          {boxVariant && boxVariant.priceUgx !== null && minis.length ? (
            <GiftBuilder
              box={{
                variantId: boxVariant.id,
                productName: boxVariant.product.name,
                label: boxVariant.label,
                priceUgx: boxVariant.priceUgx,
                purchasable: isPurchasable(boxVariant.product, boxVariant),
                slug: boxVariant.product.slug,
              }}
              minis={minis.map(({ product, variant }) => ({
                variantId: variant.id,
                productName: product.name,
                family: product.scentFamilyLabel,
                available: isPurchasable(product, variant),
                stockText: product.status === 'LIVE' ? stockText(variant.stockQty) : 'Coming soon',
              }))}
            />
          ) : (
            <EmptyState title="Gift boxes are coming soon" action={<ButtonLink href="/waitlist">Join the waitlist</ButtonLink>} />
          )}
        </div>
      </section>

      <section aria-labelledby="bundles-title" className="mt-12">
        <h2 id="bundles-title" className="text-[28px]">Bundles</h2>
        <p className="card mt-3 px-5 py-6 text-[15px] text-muted">
          Bundles are coming soon. Want something custom for an event or a big order? Message us on WhatsApp.
        </p>
      </section>
    </div>
  )
}
