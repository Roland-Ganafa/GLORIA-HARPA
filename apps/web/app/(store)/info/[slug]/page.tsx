import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getWhatsAppNumber } from '@/lib/settings'
import { waLink, waMessages } from '@/lib/whatsapp'
import { RichText } from '@/components/store/RichText'
import { ButtonLink } from '@/components/ui/primitives'
import { IconWhatsApp } from '@/components/ui/icons'

export const revalidate = 300
const PAGES = ['promise', 'faq', 'about'] as const

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const page = await db.contentPage.findUnique({ where: { slug: params.slug } })
  return { title: page?.title ?? 'Gloria Harpa' }
}

export default async function InfoPage({ params }: { params: { slug: string } }) {
  if (!PAGES.includes(params.slug as (typeof PAGES)[number])) notFound()
  const [page, wa] = await Promise.all([db.contentPage.findUnique({ where: { slug: params.slug } }), getWhatsAppNumber()])
  if (!page) notFound()
  return (
    <article className="container-shop max-w-2xl pt-6">
      <h1 className="text-[40px]">{page.title}</h1>
      <div className="mt-5">
        <RichText body={page.body} />
      </div>
      <ButtonLink href={waLink(wa, waMessages.hello())} external variant="secondary" className="mt-4">
        <IconWhatsApp size={20} /> Ask us on WhatsApp
      </ButtonLink>
    </article>
  )
}
