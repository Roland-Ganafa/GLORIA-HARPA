import Link from 'next/link'
import { Suspense } from 'react'
import { Header } from '@/components/store/Header'
import { BottomNav } from '@/components/store/BottomNav'
import { ClientBoot } from '@/components/store/ClientBoot'
import { Wordmark } from '@/components/ui/primitives'
import { getSetting, getWhatsAppNumber } from '@/lib/settings'
import { waLink, waMessages } from '@/lib/whatsapp'

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [wa, social, store] = await Promise.all([getWhatsAppNumber(), getSetting('social'), getSetting('store')])
  const whatsappHref = waLink(wa, waMessages.hello())
  const socials = [
    social.tiktok && { label: 'TikTok', href: `https://www.tiktok.com/@${social.tiktok.replace(/^@/, '')}` },
    social.instagram && { label: 'Instagram', href: `https://www.instagram.com/${social.instagram.replace(/^@/, '')}` },
    { label: 'WhatsApp', href: whatsappHref },
  ].filter(Boolean) as { label: string; href: string }[]

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-mocha px-4 py-2 text-cream focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <Header whatsappHref={whatsappHref} />
      <main id="main" className="min-h-[60vh] pb-24 md:pb-10">
        {children}
      </main>
      <footer className="border-t border-line bg-cream pb-28 pt-10 text-center md:pb-10">
        <Wordmark />
        <p className="mt-2 text-sm text-muted">
          {store.domain} · {store.location}
        </p>
        <nav aria-label="Footer" className="mt-4 flex flex-wrap justify-center gap-x-1 text-sm">
          {[
            ['/delivery', 'Delivery'],
            ['/info/faq', 'Returns'],
            ['/info/about', 'About us'],
            ['/info/promise', 'Our promise'],
            ['/resellers', 'Resellers'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="inline-flex h-11 items-center px-2 text-mocha underline-offset-4 hover:underline">
              {label}
            </Link>
          ))}
        </nav>
        <ul className="mt-1 flex justify-center gap-1 text-sm font-semibold">
          {socials.map((s) => (
            <li key={s.label}>
              <a href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center px-2 underline underline-offset-4">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </footer>
      <BottomNav />
      <Suspense fallback={null}>
        <ClientBoot />
      </Suspense>
    </>
  )
}
