'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  IconBag,
  IconChart,
  IconClose,
  IconList,
  IconLogout,
  IconMail,
  IconMenu,
  IconPackage,
  IconPlug,
  IconSettings,
  IconStore,
  IconUsers,
} from '../ui/icons'
import { Wordmark } from '../ui/primitives'

const ICONS = {
  dashboard: IconChart,
  orders: IconList,
  products: IconBag,
  collections: IconStore,
  stock: IconPackage,
  customers: IconUsers,
  resellers: IconStore,
  waitlist: IconMail,
  yoplug: IconPlug,
  settings: IconSettings,
}

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number }

export function AdminNav({ items, user, logout }: { items: NavItem[]; user: { name: string; role: string }; logout: () => Promise<void> }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  const links = (
    <ul className="space-y-0.5">
      {items.map((n) => {
        const Icon = ICONS[n.icon]
        const active = n.href === '/admin' ? pathname === '/admin' : pathname.startsWith(n.href)
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active ? 'page' : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] ${active ? 'bg-mocha font-semibold text-cream' : 'hover:bg-softblush'}`}
            >
              <Icon size={19} />
              <span className="flex-1">{n.label}</span>
              {n.badge ? (
                <span className={`rounded-full px-2 text-[12px] font-bold ${active ? 'bg-blush text-mocha' : 'bg-rose text-white'}`}>
                  {n.badge}
                  <span className="sr-only"> need attention</span>
                </span>
              ) : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )

  const footer = (
    <div className="border-t border-line pt-3">
      <p className="px-3 text-sm font-semibold">{user.name}</p>
      <p className="px-3 text-[13px] capitalize text-muted">{user.role.toLowerCase()}</p>
      <form action={logout}>
        <button type="submit" className="mt-2 flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] hover:bg-softblush">
          <IconLogout size={19} /> Sign out
        </button>
      </form>
    </div>
  )

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-cream px-3 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush" aria-label="Open admin menu" aria-expanded={open}>
          <IconMenu />
        </button>
        <Wordmark small />
        <Link href="/" className="inline-flex h-11 items-center px-2 text-sm font-semibold underline">Shop</Link>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button className="absolute inset-0 bg-mocha/40" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <nav aria-label="Admin" className="absolute inset-y-0 left-0 flex w-72 flex-col gap-3 overflow-y-auto bg-cream p-3 shadow-lift">
            <div className="flex items-center justify-between px-2">
              <Wordmark small />
              <button type="button" onClick={() => setOpen(false)} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush" aria-label="Close menu">
                <IconClose />
              </button>
            </div>
            <div className="flex-1">{links}</div>
            {footer}
          </nav>
        </div>
      )}
      {/* Desktop sidebar */}
      <nav aria-label="Admin" className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-4 border-r border-line bg-cream p-4 lg:flex">
        <Link href="/admin" className="px-3 pt-2"><Wordmark small /></Link>
        <div className="flex-1 overflow-y-auto">{links}</div>
        {footer}
      </nav>
    </>
  )
}
