import type { ProductStatus, QuizBudget, QuizOccasion, ScentFamily, Strength, VariantKind } from '@prisma/client'

/**
 * Find-my-scent matching, as specified in the design book (page 7):
 *   - Scent family picks the scent.
 *   - Budget picks the collection.
 *   - Under UGX 50,000 always suggests the 15 ml mini.
 * Occasion and strength are saved for insights but do not change the match.
 * Which scents match which family is set per product in the admin (Product → "Quiz matches").
 */

export type QuizAnswers = {
  occasion: QuizOccasion
  family: ScentFamily
  strength: Strength
  budget: QuizBudget
}

export type QuizCandidate = {
  id: string
  status: ProductStatus
  featured: boolean
  sortOrder: number
  quizFamilies: ScentFamily[]
  collectionSlug: string
  variants: { id: string; kind: VariantKind; priceUgx: number | null; isActive: boolean }[]
}

export type QuizMatch = {
  productId: string
  variantId: string // the size we recommend
  miniVariantId: string | null // offered as "Try the 15 ml mini"
  recommendsMini: boolean
  familyMatched: boolean // false when no scent is set up for that family yet
  inBudgetCollection: boolean
}

export const budgetCollection: Record<QuizBudget, string | null> = {
  UNDER_50K: null, // minis from any collection
  FROM_70K_TO_90K: 'classic',
  FROM_120K: 'signature',
}

const rank = (a: QuizCandidate, b: QuizCandidate) =>
  Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder

const variantOf = (p: QuizCandidate, kind: VariantKind) =>
  p.variants.find((v) => v.kind === kind && v.isActive && v.priceUgx !== null) ?? null

export function matchQuiz(answers: QuizAnswers, all: QuizCandidate[]): QuizMatch | null {
  // Only scents (full bottles or minis) take part; live ones first, "coming soon" only if nothing is live.
  const scents = all.filter((p) => variantOf(p, 'FULL') || variantOf(p, 'MINI'))
  const live = scents.filter((p) => p.status === 'LIVE')
  const pool = (live.length ? live : scents.filter((p) => p.status === 'COMING_SOON')).sort(rank)
  if (!pool.length) return null

  const familyPool = pool.filter((p) => p.quizFamilies.includes(answers.family))
  const target = budgetCollection[answers.budget]

  if (answers.budget === 'UNDER_50K') {
    const withMini = (familyPool.length ? familyPool : pool).filter((p) => variantOf(p, 'MINI'))
    const pick = withMini[0]
    if (!pick) return null
    const mini = variantOf(pick, 'MINI')!
    return {
      productId: pick.id,
      variantId: mini.id,
      miniVariantId: mini.id,
      recommendsMini: true,
      familyMatched: familyPool.length > 0,
      inBudgetCollection: true,
    }
  }

  const inCollection = familyPool.filter((p) => p.collectionSlug === target)
  const familyMatched = familyPool.length > 0
  const pick =
    inCollection[0] ??
    familyPool[0] ??
    pool.filter((p) => p.collectionSlug === target)[0] ??
    pool[0]

  const fullV = variantOf(pick, 'FULL')
  const miniV = variantOf(pick, 'MINI')
  const chosen = fullV ?? miniV!
  return {
    productId: pick.id,
    variantId: chosen.id,
    miniVariantId: miniV?.id ?? null,
    recommendsMini: !fullV,
    familyMatched,
    inBudgetCollection: pick.collectionSlug === target,
  }
}
