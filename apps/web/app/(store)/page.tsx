import Link from 'next/link'
import { getCollectionCards, listStoreProducts, matchesVibe } from '@/lib/catalog'
import { ugx } from '@/lib/format'
import { getWhatsAppNumber } from '@/lib/settings'
import { waLink, waMessages } from '@/lib/whatsapp'
import { Badge, ButtonLink, SectionHeading } from '@/components/ui/primitives'
import { IconArrowRight, IconPhone, IconShield, IconTruck, IconWhatsApp } from '@/components/ui/icons'
import { BottleArt } from '@/components/store/BottleArt'
import { YoPlugLogo } from '@/components/ui/YoPlugLogo'
import { ProductCard } from '@/components/store/ProductCard'
import { ScentGrid, type VibeChip } from '@/components/store/ScentGrid'

export const revalidate = 60

const collectionStyle: Record<string, string> = {
  signature: 'bg-mocha text-cream border-mocha on-dark',
  classic: 'bg-blush text-mocha border-blush',
  'mini-travel': 'bg-paper text-mocha border-line',
  'glow-skincare': 'bg-[#EFE3D6] text-mocha border-[#EFE3D6]',
}

export default async function HomePage() {
  const [collections, products, wa] = await Promise.all([getCollectionCards(), listStoreProducts(), getWhatsAppNumber()])
  const scents = products.filter((p) => p.variants.some((v) => v.kind === 'FULL' || v.kind === 'MINI'))
  const miniPrices = products.flatMap((p) => p.variants.filter((v) => v.kind === 'MINI' && v.priceUgx !== null).map((v) => v.priceUgx as number))
  const miniFrom = miniPrices.length ? Math.min(...miniPrices) : null

  return (
    <>
      {/* 1 · Blush hero */}
      <section aria-labelledby="hero-title" className="bg-blush">
        <div className="container-shop relative grid items-center gap-6 py-9 md:grid-cols-[1.2fr_1fr] md:py-16">
          <div className="pointer-events-none absolute right-3 top-[104px] sm:hidden" aria-hidden="true">
            <BottleArt size="sm" tilt className="h-[120px] w-[96px]" />
          </div>
          <div>
            <Badge>Luxury, but make it affordable</Badge>
            <h1 id="hero-title" className="mt-4 max-w-[12ch] text-[44px] sm:text-[56px] md:text-[68px]">
              Smell like a million. Pay smart.
            </h1>
            <p className="mt-4 max-w-sm text-[16px] text-mocha">
              Premium-feeling scents for every budget, delivered across Kampala.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/quiz" size="lg">Find my scent</ButtonLink>
              <ButtonLink href="/shop" variant="secondary" size="lg">Shop all</ButtonLink>
            </div>
          </div>
          <div className="hidden justify-center sm:flex">
            <BottleArt label="Harpa Gold" size="lg" tilt />
          </div>
        </div>
      </section>

      {/* 2 · Trust strip */}
      <section aria-label="Why shop with us" className="bg-mocha text-cream">
        <ul className="container-shop flex items-center justify-between gap-x-2 py-2 text-[13px] font-medium sm:justify-around sm:text-[14px]">
          <li className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap"><IconShield size={16} className="max-[400px]:hidden" /> Sealed bottles</li>
          <li className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap"><IconPhone size={16} className="max-[400px]:hidden" /> MoMo &amp; Airtel</li>
          <li className="flex min-h-[44px] items-center gap-1.5 whitespace-nowrap"><IconTruck size={16} className="max-[400px]:hidden" /> Kampala delivery</li>
        </ul>
      </section>

      <div className="container-shop space-y-14 pt-10">
        {/* 3 · Collections with starting prices */}
        <section aria-labelledby="collections-title">
          <SectionHeading id="collections-title" title="Shop by collection" />
          <ul
            className={`grid gap-3 ${
              collections.length <= 3 ? 'md:grid-cols-3' : collections.length === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {collections.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/shop/${c.slug}`}
                  className={`flex min-h-[112px] flex-wrap items-end justify-between gap-x-3 gap-y-2 rounded-card border p-5 transition-shadow hover:shadow-soft ${collectionStyle[c.slug] ?? 'bg-paper border-line'}`}
                >
                  <div>
                    {c.eyebrow && (
                      <p className={`text-[12px] font-semibold uppercase tracking-[0.16em] ${c.slug === 'signature' ? 'text-blush' : 'text-rose'}`}>
                        {c.eyebrow}
                      </p>
                    )}
                    <p className="mt-1 font-serif text-[28px] font-bold leading-none">{c.name}</p>
                    {c.tagline && <p className="mt-1.5 text-sm opacity-90">{c.tagline}</p>}
                  </div>
                  {c.fromUgx !== null && (
                    <p className="ml-auto shrink-0 text-right">
                      <span className="block text-[12px] opacity-90">from</span>
                      <span className="font-bold">{ugx(c.fromUgx)}</span>
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* 4 · Meet the scents */}
        <section aria-labelledby="scents-title">
          <SectionHeading
            id="scents-title"
            title="Meet the scents"
            action={
              <Link href="/shop" className="inline-flex h-11 items-center text-[15px] font-semibold underline underline-offset-4">
                See all
              </Link>
            }
          />
          {scents.length ? (
            <ScentGrid
              items={scents.map((p, i) => ({
                id: p.id,
                vibes: (['sweet', 'fresh', 'sensual'] as VibeChip[]).filter((v) => matchesVibe(p, v)),
                node: <ProductCard product={p} index={i} priority={i < 2} />,
              }))}
            />
          ) : (
            <p className="card px-5 py-8 text-center text-muted">Our scents are on their way. Join the waitlist to hear first.</p>
          )}
        </section>

        {/* 5 · Quiz invitation */}
        <section aria-labelledby="quiz-title" className="on-dark rounded-card bg-mocha p-6 text-cream md:p-10">
          <Badge tone="blush">4 taps · 30 seconds</Badge>
          <h2 id="quiz-title" className="mt-4 max-w-md text-[30px] md:text-[40px]">
            Can&apos;t smell through a screen? We&apos;ll match you.
          </h2>
          <p className="mt-3 max-w-md text-[15px] text-cream/90">
            Tell us where you&apos;ll wear it and what you love. We&apos;ll pick your Gloria Harpa scent.
          </p>
          <ButtonLink href="/quiz" variant="on-dark" className="mt-6">
            Take the scent quiz <IconArrowRight size={18} />
          </ButtonLink>
        </section>

        {/* 6 · Start mini */}
        <section aria-labelledby="mini-title">
          <Link href="/shop/mini-travel" className="flex items-center gap-4 rounded-card border border-line bg-softblush p-5 transition-shadow hover:shadow-soft">
            <BottleArt size="sm" />
            <div>
              <h2 id="mini-title" className="text-[24px]">Not sure yet? Start mini.</h2>
              <p className="mt-1 text-[15px] text-mocha">
                Every scent comes in a 15 ml pocket size{miniFrom !== null ? <> from {ugx(miniFrom)}</> : null}.
              </p>
            </div>
            <IconArrowRight className="ml-auto shrink-0" />
          </Link>
        </section>

        {/* 7 · WhatsApp + Yo Plug */}
        <section aria-labelledby="chat-title" className="card p-6 text-center md:p-8">
          <h2 id="chat-title" className="text-[28px]">Rather chat first?</h2>
          <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted">
            Ask about a scent, place an order or arrange delivery on WhatsApp.
          </p>
          <ButtonLink href={waLink(wa, waMessages.hello())} external className="mt-5 w-full max-w-xs">
            <IconWhatsApp size={20} /> Order on WhatsApp
          </ButtonLink>
          <p className="mt-5 flex items-center justify-center gap-2 text-sm text-muted">
            Also find us on <YoPlugLogo height={30} />
          </p>
        </section>
      </div>
    </>
  )
}
