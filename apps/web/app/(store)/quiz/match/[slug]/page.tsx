import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { ButtonLink, Eyebrow } from '@/components/ui/primitives'
import { BottleArt } from '@/components/store/BottleArt'

export const revalidate = 300

async function load(slug: string) {
  return db.product.findFirst({
    where: { slug, status: { in: ['LIVE', 'COMING_SOON'] } },
    select: { name: true, slug: true, description: true, moodLine: true, scentFamilyLabel: true },
  })
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await load(params.slug)
  if (!p) return {}
  const title = `I'm a ${p.name} girl`
  return {
    title,
    description: 'Find your Gloria Harpa scent in four taps.',
    openGraph: { title, images: [{ url: `/api/og/match/${p.slug}`, width: 1080, height: 1350 }] },
  }
}

/** Landing page for a shared quiz result. */
export default async function SharedMatchPage({ params }: { params: { slug: string } }) {
  const p = await load(params.slug)
  if (!p) notFound()
  return (
    <div className="container-shop pt-8">
      <div className="mx-auto max-w-md text-center">
        <div className="flex justify-center rounded-card bg-blush py-10">
          <BottleArt label={p.name} size="lg" tilt />
        </div>
        <Eyebrow className="mt-6">A friend&apos;s match</Eyebrow>
        <h1 className="mt-2 text-[40px]">They&apos;re a {p.name} girl</h1>
        {(p.description || p.moodLine) && <p className="mt-2 text-[16px]">{p.description ?? p.moodLine}</p>}
        <div className="mt-6 flex flex-col gap-3">
          <ButtonLink href="/quiz">Find my scent</ButtonLink>
          <ButtonLink href={`/products/${p.slug}`} variant="secondary">See {p.name}</ButtonLink>
        </div>
      </div>
    </div>
  )
}
