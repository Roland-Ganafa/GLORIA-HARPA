import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { isPurchasable, stockText } from '@/lib/catalog'
import { jsonError } from '@/lib/http'

const schema = z.object({
  items: z
    .array(z.object({ variantId: z.string().min(1).max(40), giftSelection: z.array(z.string().max(40)).max(3).optional() }))
    .max(30),
})

/** Re-prices the bag and checks availability. Display only — checkout re-validates everything. */
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError('VALIDATION', 'Invalid bag', 422)
  const ids = new Set<string>()
  parsed.data.items.forEach((i) => {
    ids.add(i.variantId)
    i.giftSelection?.forEach((g) => ids.add(g))
  })
  const variants = await db.productVariant.findMany({
    where: { id: { in: Array.from(ids) } },
    include: { product: { select: { name: true, slug: true, status: true } } },
  })
  return NextResponse.json({
    variants: variants.map((v) => ({
      variantId: v.id,
      productName: v.product.name,
      productSlug: v.product.slug,
      label: v.label,
      kind: v.kind,
      priceUgx: v.priceUgx,
      stockQty: Math.max(0, v.stockQty),
      purchasable: isPurchasable(v.product, v),
      stockText: v.product.status === 'LIVE' ? stockText(v.stockQty) : 'Not available right now',
    })),
  })
}
