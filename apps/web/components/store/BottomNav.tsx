'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { IconBag, IconGift, IconGrid, IconHome, IconSparkle } from '../ui/icons'
import { useBagCount } from './bag-store'
import { NAV } from './nav'

const ICONS = [IconHome, IconSparkle, IconGrid, IconGift, IconBag]

/** Five tabs at the bottom, like an app — thumbs live at the bottom (design book p.5). Phones and small tablets only. */
export function BottomNav() {
  const pathname = usePathname()
  const count = useBagCount()
  if (pathname.startsWith('/products/')) return null // the product page has its own sticky buy bar
  return (
    <nav
      aria-label="Shop tabs"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {NAV.map((n, i) => {
          const Icon = ICONS[i]
          const active = n.match(pathname)
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[12px] ${active ? 'font-bold text-mocha' : 'font-medium text-muted'}`}
              >
                <span className={`flex h-8 w-12 items-center justify-center rounded-full ${active ? 'bg-softblush' : ''}`}>
                  <Icon size={21} />
                </span>
                {n.label}
                {n.href === '/bag' && count > 0 && (
                  <span className="absolute right-[calc(50%-20px)] top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose px-1 text-[11px] font-bold text-white">
                    <span className="sr-only">items in bag: </span>
                    {count}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
