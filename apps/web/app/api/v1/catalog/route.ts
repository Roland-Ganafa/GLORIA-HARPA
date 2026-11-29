import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { appUrl, getSetting } from '@/lib/settings'
import { buildYoPlugProduct } from '@/lib/yoplug/contract'

export const revalidate = 300

/**
 * Read-only public catalogue feed (Gloria Harpa's side of the Yo Plug contract).
 * Live and coming-soon products only. Never exposes costs, margins, wholesale prices or exact stock.
 */
export async function GET() {
  const [products, store] = await Promise.all([
    db.product.findMany({
      where: { status: { in: ['LIVE', 'COMING_SOON'] }, yoPlugListed: true },
      include: { collection: true, images: { orderBy: { sortOrder: 'asc' } }, variants: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { sortOrder: 'asc' },
    }),
    getSetting('store'),
  ])
  const base = appUrl()
  return NextResponse.json({
    merchant: { name: store.name, website: base, location: store.location, deliversNationwide: true },
    generatedAt: new Date().toISOString(),
    products: products.map((p) => buildYoPlugProduct(p, base, store.location)),
  })
}
