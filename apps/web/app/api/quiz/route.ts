import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { matchQuiz } from '@/lib/quiz'
import { PUBLIC_STATUSES } from '@/lib/catalog'
import { rateLimit } from '@/lib/rate-limit'
import { clientIpFrom, jsonError } from '@/lib/http'

const schema = z.object({
  occasion: z.enum(['WORK', 'EVERYDAY', 'DATE_NIGHT', 'GIFT']),
  family: z.enum(['SWEET', 'FRESH', 'FLORAL', 'WARM_SPICY']),
  strength: z.enum(['SOFT', 'BALANCED', 'BOLD']),
  budget: z.enum(['UNDER_50K', 'FROM_70K_TO_90K', 'FROM_120K']),
})

export async function POST(req: Request) {
  const limited = rateLimit(`quiz:${clientIpFrom(req)}`, 30, 10 * 60 * 1000)
  if (!limited.ok) return jsonError('RATE_LIMITED', 'Too many tries. Please wait a few minutes.', 429)

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError('VALIDATION', 'Please answer all four questions.', 422)
  const answers = parsed.data

  const products = await db.product.findMany({
    where: { status: { in: PUBLIC_STATUSES } },
    include: { collection: true, variants: true, images: { orderBy: { sortOrder: 'asc' } } },
  })
  const match = matchQuiz(
    answers,
    products.map((p) => ({
      id: p.id,
      status: p.status,
      featured: p.featured,
      sortOrder: p.sortOrder,
      quizFamilies: p.quizFamilies,
      collectionSlug: p.collection.slug,
      variants: p.variants,
    })),
  )

  // Every answer is saved (anonymously — no name or phone) so the shop learns what customers want.
  await db.quizResponse.create({
    data: {
      ...answers,
      recommendedProductId: match?.productId ?? null,
      recommendedVariantId: match?.variantId ?? null,
    },
  })

  if (!match) return NextResponse.json({ match: null })
  const p = products.find((x) => x.id === match.productId)!
  const chosen = p.variants.find((v) => v.id === match.variantId)!
  const mini = match.miniVariantId ? p.variants.find((v) => v.id === match.miniVariantId) : null
  const photo = p.images.find((i) => !i.isPlaceholder)

  return NextResponse.json({
    match: {
      name: p.name,
      slug: p.slug,
      collection: p.collection.name,
      moodLine: p.moodLine,
      description: p.description,
      scentFamilyLabel: p.scentFamilyLabel,
      status: p.status,
      image: photo ? { url: photo.url, alt: photo.alt } : null,
      variant: { id: chosen.id, label: chosen.label, kind: chosen.kind, sizeMl: chosen.sizeMl, sizeConfirmed: chosen.sizeConfirmed, priceUgx: chosen.priceUgx },
      mini: mini && mini.id !== chosen.id ? { id: mini.id, label: mini.label, priceUgx: mini.priceUgx } : null,
      recommendsMini: match.recommendsMini,
      familyMatched: match.familyMatched,
      inBudgetCollection: match.inBudgetCollection,
    },
  })
}
