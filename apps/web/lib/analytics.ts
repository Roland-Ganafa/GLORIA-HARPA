import type { SalesChannel } from '@prisma/client'
import { db } from './db'

const DAY = 24 * 60 * 60 * 1000
const COUNTED = ['CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED'] as const

/** Dashboard numbers. Every metric is computed from real orders; null means "no data yet". */
export async function dashboardMetrics(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * DAY)
  const monthAgo = new Date(now.getTime() - 30 * DAY)

  const [weekOrders, monthItems, customersWithOrders, repeatCustomers, channelGroups, pendingCount] = await Promise.all([
    db.order.findMany({
      where: { createdAt: { gte: weekAgo }, status: { in: [...COUNTED] } },
      select: { totalUgx: true, subtotalUgx: true },
    }),
    db.orderItem.findMany({
      where: { order: { createdAt: { gte: monthAgo }, status: { in: [...COUNTED] } } },
      select: { variantId: true, productName: true, variantLabel: true, quantity: true, lineTotalUgx: true, unitCostUgx: true },
    }),
    db.customer.count({ where: { orders: { some: { status: { in: [...COUNTED] } } } } }),
    db.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count FROM (
        SELECT "customerId" FROM "Order"
        WHERE status IN ('CONFIRMED','PACKED','ON_THE_WAY','DELIVERED')
        GROUP BY "customerId" HAVING COUNT(*) >= 2
      ) t`,
    db.order.groupBy({
      by: ['channel'],
      where: { createdAt: { gte: monthAgo }, status: { in: [...COUNTED] } },
      _count: { _all: true },
      _sum: { totalUgx: true },
    }),
    db.order.count({ where: { status: 'PENDING' } }),
  ])

  const salesWeek = weekOrders.length ? weekOrders.reduce((s, o) => s + o.totalUgx, 0) : null
  const aov = weekOrders.length ? Math.round(salesWeek! / weekOrders.length) : null

  // Gross margin over the last 30 days, only on lines where cost is known.
  const costed = monthItems.filter((i) => i.unitCostUgx !== null)
  const revenueCosted = costed.reduce((s, i) => s + i.lineTotalUgx, 0)
  const costTotal = costed.reduce((s, i) => s + (i.unitCostUgx as number) * i.quantity, 0)
  const grossMargin = revenueCosted > 0 ? (revenueCosted - costTotal) / revenueCosted : null
  const uncostedLines = monthItems.length - costed.length

  const repeatRate = customersWithOrders > 0 ? Number(repeatCustomers[0]?.count ?? 0) / customersWithOrders : null

  const channels: Record<SalesChannel, { orders: number; revenue: number }> = {
    WEBSITE: { orders: 0, revenue: 0 },
    WHATSAPP: { orders: 0, revenue: 0 },
    YO_PLUG: { orders: 0, revenue: 0 },
  }
  channelGroups.forEach((g) => {
    channels[g.channel] = { orders: g._count._all, revenue: g._sum.totalUgx ?? 0 }
  })

  // Best sellers by units in the last 30 days
  const sold = new Map<string, { name: string; units: number; revenue: number }>()
  monthItems.forEach((i) => {
    const cur = sold.get(i.variantId) ?? { name: `${i.productName} · ${i.variantLabel}`, units: 0, revenue: 0 }
    cur.units += i.quantity
    cur.revenue += i.lineTotalUgx
    sold.set(i.variantId, cur)
  })
  const bestSellers = Array.from(sold.values()).sort((a, b) => b.units - a.units).slice(0, 5)

  return {
    salesWeek,
    ordersWeek: weekOrders.length,
    aov,
    grossMargin,
    uncostedLines,
    repeatRate,
    customersWithOrders,
    channels,
    bestSellers,
    soldVariantIds: new Set(sold.keys()),
    pendingCount,
  }
}

export async function reorderAlerts() {
  const variants = await db.productVariant.findMany({
    where: { isActive: true, product: { status: { not: 'DRAFT' } } },
    include: { product: { select: { name: true, id: true } } },
    orderBy: { stockQty: 'asc' },
  })
  return variants.filter((v) => v.stockQty <= v.reorderLevel)
}

export async function slowMovers(soldVariantIds: Set<string>) {
  const live = await db.productVariant.findMany({
    where: { isActive: true, stockQty: { gt: 0 }, product: { status: 'LIVE' }, createdAt: { lt: new Date(Date.now() - 14 * DAY) } },
    include: { product: { select: { name: true } } },
  })
  return live.filter((v) => !soldVariantIds.has(v.id))
}

export async function quizInsights() {
  const [total, byFamily, byBudget, byOccasion, byStrength, topMatches] = await Promise.all([
    db.quizResponse.count(),
    db.quizResponse.groupBy({ by: ['family'], _count: { _all: true } }),
    db.quizResponse.groupBy({ by: ['budget'], _count: { _all: true } }),
    db.quizResponse.groupBy({ by: ['occasion'], _count: { _all: true } }),
    db.quizResponse.groupBy({ by: ['strength'], _count: { _all: true } }),
    db.quizResponse.groupBy({
      by: ['recommendedProductId'],
      _count: { _all: true },
      where: { recommendedProductId: { not: null } },
      orderBy: { _count: { recommendedProductId: 'desc' } },
      take: 5,
    }),
  ])
  const names = await db.product.findMany({
    where: { id: { in: topMatches.map((t) => t.recommendedProductId!) } },
    select: { id: true, name: true },
  })
  return {
    total,
    byFamily: byFamily.map((g) => ({ key: g.family, count: g._count._all })),
    byBudget: byBudget.map((g) => ({ key: g.budget, count: g._count._all })),
    byOccasion: byOccasion.map((g) => ({ key: g.occasion, count: g._count._all })),
    byStrength: byStrength.map((g) => ({ key: g.strength, count: g._count._all })),
    topMatches: topMatches.map((t) => ({
      name: names.find((n) => n.id === t.recommendedProductId)?.name ?? 'Removed product',
      count: t._count._all,
    })),
  }
}

/** Everything the design book lists as "still to confirm before launch", read from live data. */
export async function launchChecklist() {
  const [unpricedOrUnconfirmed, unconfirmedSizes, notesPending, noPhotos, zones, wa, social, payments] = await Promise.all([
    db.productVariant.count({ where: { isActive: true, OR: [{ priceUgx: null }, { priceConfirmed: false }] } }),
    db.productVariant.count({ where: { isActive: true, kind: { in: ['FULL', 'MINI'] }, sizeConfirmed: false } }),
    db.product.count({ where: { status: { not: 'DRAFT' }, notesConfirmed: false, scentFamily: { not: null } } }),
    db.product.count({ where: { status: { not: 'DRAFT' }, images: { none: { isPlaceholder: false } } } }),
    db.deliveryZone.count({ where: { isActive: true, feeConfirmed: false, feeUgx: { not: null } } }),
    db.setting.findUnique({ where: { key: 'whatsapp' } }),
    db.setting.findUnique({ where: { key: 'social' } }),
    Promise.resolve((process.env.PAYMENT_PROVIDER || '').toLowerCase()),
  ])
  const waNumber = ((wa?.value as { number?: string }) ?? {}).number
  const socials = (social?.value as { tiktok?: string; instagram?: string }) ?? {}
  return [
    { label: 'Final prices', todo: unpricedOrUnconfirmed, detail: `${unpricedOrUnconfirmed} size(s) with a planning price` },
    { label: 'Final bottle sizes', todo: unconfirmedSizes, detail: `${unconfirmedSizes} size(s) not confirmed` },
    { label: 'Confirmed scent notes', todo: notesPending, detail: `${notesPending} scent(s) waiting for sample testing` },
    { label: 'Real product photos', todo: noPhotos, detail: `${noPhotos} product(s) using illustrations` },
    { label: 'Courier quotes', todo: zones, detail: `${zones} delivery fee(s) not confirmed` },
    { label: 'Business WhatsApp number', todo: waNumber ? 0 : 1, detail: waNumber ? 'Set' : 'Not set' },
    { label: 'Social handles', todo: socials.tiktok && socials.instagram ? 0 : 1, detail: 'TikTok and Instagram' },
    {
      label: 'Payment gateway account',
      todo: payments && payments !== 'mock' ? 0 : 1,
      detail: payments === 'mock' ? 'Test mode only' : 'Not connected',
    },
  ]
}
