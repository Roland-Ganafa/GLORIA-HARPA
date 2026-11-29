'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { IconBag, IconClose, IconMenu, IconWhatsApp } from '../ui/icons'
import { Wordmark } from '../ui/primitives'
import { useBagCount } from './bag-store'
import { NAV } from './nav'

const INFO_LINKS = [
  { href: '/info/promise', label: 'Our promise' },
  { href: '/delivery', label: 'Delivery zones and fees' },
  { href: '/info/faq', label: 'Returns and FAQ' },
  { href: '/info/about', label: 'About Gloria Harpa' },
  { href: '/resellers', label: 'Resellers' },
  { href: '/waitlist', label: 'Join the waitlist' },
]

export function Header({ whatsappHref }: { whatsappHref: string }) {
  const [open, setOpen] = useState(false)
  const count = useBagCount()
  const pathname = usePathname()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-cream/95 backdrop-blur supports-[backdrop-filter]:bg-cream/85">
      <div className="container-shop flex h-14 items-center justify-between gap-2 md:h-16">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-ml-2 inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="site-menu"
        >
          <IconMenu />
        </button>

        <Link href="/" className="rounded-md px-1" aria-label="Gloria Harpa home">
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden flex-1 justify-center gap-1 md:flex">
          {NAV.filter((n) => n.href !== '/bag').map((n) => {
            const active = n.match(pathname)
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex h-11 items-center rounded-full px-4 text-[15px] font-medium ${active ? 'bg-softblush' : 'hover:bg-softblush'}`}
              >
                {n.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush"
            aria-label="Chat with Gloria Harpa on WhatsApp"
          >
            <IconWhatsApp />
          </a>
          <Link
            href="/bag"
            className="relative -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush"
            aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`}
          >
            <IconBag />
            {count > 0 && (
              <span className="absolute right-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu" id="site-menu">
          <button className="absolute inset-0 bg-mocha/40" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-cream shadow-lift">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <Wordmark small />
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush"
                aria-label="Close menu"
              >
                <IconClose />
              </button>
            </div>
            <nav aria-label="Site" className="flex-1 overflow-y-auto px-2 py-3">
              <p className="eyebrow px-3 pb-1 pt-2">Shop</p>
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="flex h-12 items-center rounded-xl px-3 text-[16px] font-medium hover:bg-softblush">
                  {n.label}
                </Link>
              ))}
              <p className="eyebrow px-3 pb-1 pt-5">Good to know</p>
              {INFO_LINKS.map((n) => (
                <Link key={n.href} href={n.href} className="flex h-12 items-center rounded-xl px-3 text-[16px] font-medium hover:bg-softblush">
                  {n.label}
                </Link>
              ))}
            </nav>
            <div className="border-t border-line p-4">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-mocha font-semibold text-cream"
              >
                <IconWhatsApp size={20} /> Chat on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
