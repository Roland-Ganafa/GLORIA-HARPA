import { describe, expect, it, vi } from 'vitest'
import { computeTotals, parseUgx, unitCost, variantMargin } from '@/lib/pricing'
import { displayPhone, normalizeUgPhone } from '@/lib/phone'
import { matchQuiz, type QuizCandidate } from '@/lib/quiz'
import { waLink, waMessages, waOrderMessage } from '@/lib/whatsapp'
import { cardVariant, isPurchasable, isScentProduct, matchesVibe, stockText } from '@/lib/catalog'
import { can } from '@/lib/auth/permissions'
import { buildYoPlugProduct, yoPlugIssues } from '@/lib/yoplug/contract'
import { formatReference } from '@/lib/orders/create'
import { nextStatuses } from '@/lib/orders/status'
import { ugx, ugxShort } from '@/lib/format'

describe('money', () => {
  it('computes totals in whole UGX', () => {
    expect(computeTotals([{ unitPriceUgx: 120000, quantity: 1 }, { unitPriceUgx: 35000, quantity: 1 }], 5000)).toEqual({
      subtotalUgx: 155000,
      deliveryFeeUgx: 5000,
      totalUgx: 160000,
      deliveryFeePending: false,
    })
  })
  it('keeps a pending courier fee out of the total', () => {
    const t = computeTotals([{ unitPriceUgx: 70000, quantity: 2 }], null)
    expect(t.totalUgx).toBe(140000)
    expect(t.deliveryFeePending).toBe(true)
  })
  it('rejects fractional or negative prices and zero quantities', () => {
    expect(() => computeTotals([{ unitPriceUgx: 10.5, quantity: 1 }], 0)).toThrow()
    expect(() => computeTotals([{ unitPriceUgx: -1, quantity: 1 }], 0)).toThrow()
    expect(() => computeTotals([{ unitPriceUgx: 1000, quantity: 0 }], 0)).toThrow()
  })
  it('parses staff-typed amounts', () => {
    expect(parseUgx('120,000')).toBe(120000)
    expect(parseUgx('UGX 35 000')).toBe(35000)
    expect(parseUgx('')).toBeNull()
    expect(parseUgx('0')).toBe(0)
    expect(() => parseUgx('12.5')).toThrow()
    expect(() => parseUgx('abc')).toThrow()
  })
  it('formats prices in full', () => {
    expect(ugx(160000)).toBe('UGX 160,000')
    expect(ugx(null)).toBe('Price to be confirmed')
    expect(ugxShort(120000)).toBe('120k')
  })
})

describe('margins', () => {
  it('distinguishes missing cost from zero cost', () => {
    expect(variantMargin({ priceUgx: 35000, costUgx: null, packagingCostUgx: 3000 })).toMatchObject({ marginUgx: null, missing: ['cost'] })
    expect(variantMargin({ priceUgx: 35000, costUgx: 0, packagingCostUgx: 0 })).toMatchObject({ marginUgx: 35000, marginPct: 1, missing: [] })
  })
  it('calculates gross margin from stored costs', () => {
    const m = variantMargin({ priceUgx: 120000, costUgx: 60000, packagingCostUgx: 6000 })
    expect(m.marginUgx).toBe(54000)
    expect(m.marginPct).toBeCloseTo(0.45)
  })
  it('only snapshots unit cost when both costs are known', () => {
    expect(unitCost({ costUgx: 10000, packagingCostUgx: 2000 })).toBe(12000)
    expect(unitCost({ costUgx: 10000, packagingCostUgx: null })).toBeNull()
  })
})

describe('phone numbers', () => {
  it.each([
    ['0772123456', '+256772123456'],
    ['0772 123 456', '+256772123456'],
    ['+256 772 123 456', '+256772123456'],
    ['256701234567', '+256701234567'],
    ['772123456', '+256772123456'],
  ])('normalises %s', (input, out) => expect(normalizeUgPhone(input)).toBe(out))
  it.each(['', '12345', '0412123456', '+254712345678', '07721234567'])('rejects %s', (input) => expect(normalizeUgPhone(input)).toBeNull())
  it('displays nicely', () => expect(displayPhone('+256772123456')).toBe('+256 772 123 456'))
})

const cand = (id: string, collectionSlug: string, quizFamilies: QuizCandidate['quizFamilies'], extra: Partial<QuizCandidate> = {}): QuizCandidate => ({
  id,
  status: 'LIVE',
  featured: false,
  sortOrder: 0,
  quizFamilies,
  collectionSlug,
  variants: [
    { id: `${id}-mini`, kind: 'MINI', priceUgx: 35000, isActive: true },
    { id: `${id}-full`, kind: 'FULL', priceUgx: collectionSlug === 'signature' ? 120000 : 70000, isActive: true },
  ],
  ...extra,
})

describe('scent quiz matching (design book p.7)', () => {
  const catalogue = [
    cand('gold', 'signature', ['FLORAL'], { featured: true }),
    cand('royal', 'signature', ['SWEET', 'WARM_SPICY']),
    cand('bloom', 'classic', ['FLORAL']),
    cand('fresh', 'classic', ['FRESH']),
  ]
  const base = { occasion: 'WORK', strength: 'BALANCED' } as const

  it('family picks the scent, budget picks the collection', () => {
    expect(matchQuiz({ ...base, family: 'FLORAL', budget: 'FROM_120K' }, catalogue)).toMatchObject({ productId: 'gold', variantId: 'gold-full', inBudgetCollection: true })
    expect(matchQuiz({ ...base, family: 'FLORAL', budget: 'FROM_70K_TO_90K' }, catalogue)).toMatchObject({ productId: 'bloom', variantId: 'bloom-full' })
  })
  it('under UGX 50,000 always suggests the 15 ml mini', () => {
    const m = matchQuiz({ ...base, family: 'SWEET', budget: 'UNDER_50K' }, catalogue)
    expect(m).toMatchObject({ productId: 'royal', variantId: 'royal-mini', recommendsMini: true })
  })
  it('falls back to the family match in another collection, flagged as outside the budget collection', () => {
    const m = matchQuiz({ ...base, family: 'FRESH', budget: 'FROM_120K' }, catalogue)
    expect(m).toMatchObject({ productId: 'fresh', familyMatched: true, inBudgetCollection: false })
  })
  it('flags when no scent is set up for a family', () => {
    const m = matchQuiz({ ...base, family: 'WARM_SPICY', budget: 'FROM_70K_TO_90K' }, catalogue.filter((c) => c.id !== 'royal'))
    expect(m?.familyMatched).toBe(false)
  })
  it('occasion and strength do not change the match', () => {
    const a = matchQuiz({ occasion: 'GIFT', strength: 'BOLD', family: 'FLORAL', budget: 'FROM_120K' }, catalogue)
    const b = matchQuiz({ occasion: 'WORK', strength: 'SOFT', family: 'FLORAL', budget: 'FROM_120K' }, catalogue)
    expect(a).toEqual(b)
  })
  it('prefers live scents over coming soon, and returns null with no scents', () => {
    const list = [cand('soon', 'signature', ['FLORAL'], { status: 'COMING_SOON' }), cand('live', 'classic', ['FRESH'])]
    expect(matchQuiz({ ...base, family: 'FLORAL', budget: 'FROM_120K' }, list)?.productId).toBe('live')
    expect(matchQuiz({ ...base, family: 'FLORAL', budget: 'FROM_120K' }, [])).toBeNull()
  })
})

describe('WhatsApp messages', () => {
  it('pre-fills the product message from the design book', () => {
    expect(waMessages.product('Harpa Gold', 'Full bottle')).toBe("Hi Gloria Harpa! I'd like Harpa Gold, Full bottle.")
  })
  it('uses the one business number, or lets the customer pick a chat when it is not set', () => {
    expect(waLink('256772123456', 'Hi')).toBe('https://wa.me/256772123456?text=Hi')
    expect(waLink(null, 'Hi there')).toBe('https://wa.me/?text=Hi%20there')
  })
  it('builds a structured order message with everything needed', () => {
    const msg = waOrderMessage({
      customerName: 'Sarah N.',
      customerPhone: '+256772123456',
      zoneName: 'Kampala Central',
      area: 'Ntinda',
      subtotalUgx: 155000,
      deliveryFeeUgx: 5000,
      paymentLabel: 'MTN MoMo',
      lines: [
        { productName: 'Harpa Gold', variantLabel: 'Full bottle', quantity: 1, unitPriceUgx: 120000 },
        { productName: 'Harpa Bloom', variantLabel: 'Mini 15 ml', quantity: 1, unitPriceUgx: 35000 },
      ],
    })
    for (const s of ['Sarah N.', '+256772123456', 'Harpa Gold, Full bottle × 1', 'UGX 120,000', 'Ntinda, Kampala Central', 'Total: UGX 160,000']) {
      expect(msg).toContain(s)
    }
  })
  it('says the courier fee is still to confirm for upcountry', () => {
    const msg = waOrderMessage({ customerName: 'A', customerPhone: 'B', zoneName: 'Upcountry', area: 'Gulu', subtotalUgx: 70000, deliveryFeeUgx: null, lines: [] })
    expect(msg).toContain('Courier quote')
    expect(msg).toContain('+ courier fee')
  })
})

describe('catalogue rules', () => {
  it('describes stock in words', () => {
    expect(stockText(0)).toBe('Sold out')
    expect(stockText(3)).toBe('Only 3 left')
    expect(stockText(10)).toBe('In stock')
  })
  it('only sells live, active, priced, in-stock sizes', () => {
    const v = { isActive: true, priceUgx: 35000, stockQty: 2 }
    expect(isPurchasable({ status: 'LIVE' }, v)).toBe(true)
    expect(isPurchasable({ status: 'COMING_SOON' }, v)).toBe(false)
    expect(isPurchasable({ status: 'DRAFT' }, v)).toBe(false)
    expect(isPurchasable({ status: 'LIVE' }, { ...v, priceUgx: null })).toBe(false)
    expect(isPurchasable({ status: 'LIVE' }, { ...v, stockQty: 0 })).toBe(false)
  })
  it('shows the full bottle price on scent cards', () => {
    expect(cardVariant([{ kind: 'MINI', priceUgx: 35000 }, { kind: 'FULL', priceUgx: 120000 }])?.priceUgx).toBe(120000)
  })
  it('filters by vibe without inventing attributes', () => {
    expect(matchesVibe({ scentFamily: 'SWEET', vibeTags: [] }, 'sweet')).toBe(true)
    expect(matchesVibe({ scentFamily: 'FLORAL', vibeTags: [] }, 'sensual')).toBe(false)
    expect(matchesVibe({ scentFamily: 'FLORAL', vibeTags: ['Sensual'] }, 'sensual')).toBe(true)
  })
  it('formats order references', () => expect(formatReference(1)).toBe('GH-0001'))
  it('orders move forward only', () => {
    expect(nextStatuses('CONFIRMED')).toEqual(['PACKED', 'CANCELLED'])
    expect(nextStatuses('DELIVERED')).toEqual([])
  })
})

describe('roles', () => {
  it('keeps costs, settings and payments away from staff', () => {
    expect(can('STAFF', 'orders.manage')).toBe(true)
    expect(can('STAFF', 'costs.view')).toBe(false)
    expect(can('STAFF', 'products.manage')).toBe(false)
    expect(can('MANAGER', 'costs.view')).toBe(true)
    expect(can('MANAGER', 'settings.manage')).toBe(false)
    expect(can('OWNER', 'payments.manage')).toBe(true)
  })
})

describe('Yo Plug contract', () => {
  const p = {
    id: 'p1',
    slug: 'harpa-royal',
    name: 'Harpa Royal',
    status: 'LIVE' as const,
    scentFamily: 'SWEET' as const,
    scentFamilyLabel: 'Sweet vanilla + oud',
    vibeTags: ['sweet', 'bold', 'date night'],
    occasionTags: ['Events', 'Gifting'],
    collection: { name: 'Signature' },
    images: [{ url: '/uploads/x.webp', isPlaceholder: false }],
    variants: [
      { label: 'Mini 15 ml', kind: 'MINI' as const, sizeMl: 15, priceUgx: 35000, priceConfirmed: true, stockQty: 2, isActive: true },
      { label: 'Full bottle', kind: 'FULL' as const, sizeMl: null, priceUgx: 120000, priceConfirmed: true, stockQty: 0, isActive: true },
    ],
  }
  it('builds the product record Yo Plug reads, with an attributed deep link and no costs', () => {
    const y = buildYoPlugProduct(p, 'https://gloriaharpa.store')
    expect(y).toMatchObject({ name: 'Harpa Royal', collection: 'Signature', scentFamily: 'Sweet vanilla + oud', priceFromUgx: 35000, stockStatus: 'low', location: 'Kampala, Uganda' })
    expect(y.productUrl).toBe('https://gloriaharpa.store/products/harpa-royal?ref=yoplug&utm_source=yoplug')
    expect(y.sizes[1].stockStatus).toBe('sold_out')
    expect(JSON.stringify(y)).not.toMatch(/cost|wholesale/i)
  })
  it('lists what needs attention', () => {
    expect(yoPlugIssues(p)).toEqual([])
    expect(yoPlugIssues({ ...p, images: [], variants: [{ ...p.variants[0], priceConfirmed: false }] })).toEqual(['Price not confirmed', 'No real product photo'])
  })
  it('does not ask skincare for a scent family', () => {
    const soap = { ...p, scentFamily: null, scentFamilyLabel: null, variants: [{ ...p.variants[0], kind: 'OTHER' as const, label: '100 g' }] }
    expect(yoPlugIssues(soap)).toEqual([])
    expect(yoPlugIssues({ ...soap, variants: [{ ...p.variants[1] }] })).toEqual(['No scent family'])
  })
})

describe('scents vs other products', () => {
  it('treats anything with a bottle, mini, gift box or mist as a scent', () => {
    expect(isScentProduct({ variants: [{ kind: 'FULL' }] })).toBe(true)
    expect(isScentProduct({ variants: [{ kind: 'OTHER' }, { kind: 'BODY_MIST' }] })).toBe(true)
    expect(isScentProduct({ variants: [{ kind: 'GIFT_BOX' }] })).toBe(true)
  })
  it('treats skincare (only OTHER sizes) as not a scent', () => {
    expect(isScentProduct({ variants: [{ kind: 'OTHER' }] })).toBe(false)
  })
})

describe('site URL', () => {
  it('uses APP_URL without a trailing slash', async () => {
    const { appUrl } = await import('@/lib/site')
    vi.stubEnv('APP_URL', 'https://gloriaharpa.store/')
    expect(appUrl()).toBe('https://gloriaharpa.store')
    vi.unstubAllEnvs()
  })
  it('never sends customers to localhost in production', async () => {
    const { appUrl } = await import('@/lib/site')
    vi.stubEnv('APP_URL', '')
    vi.stubEnv('NODE_ENV', 'production')
    expect(appUrl()).toBe('https://gloriaharpa.store')
    vi.unstubAllEnvs()
  })
})
