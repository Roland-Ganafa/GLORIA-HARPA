import { randomUUID } from 'node:crypto'
import { db } from '@/lib/db'

export async function resetDb() {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`)
}

/** A small catalogue mirroring the design book's reference content. */
export async function seedCatalogue(opts: { stock?: number } = {}) {
  const stock = opts.stock ?? 5
  const signature = await db.collection.create({ data: { slug: 'signature', name: 'Signature', sortOrder: 1 } })
  const classic = await db.collection.create({ data: { slug: 'classic', name: 'Classic', sortOrder: 2 } })
  const mini = await db.collection.create({ data: { slug: 'mini-travel', name: 'Mini & Travel', sortOrder: 3 } })

  const mk = (slug: string, name: string, collectionId: string, family: 'SWEET' | 'FRESH' | 'FLORAL', quiz: ('SWEET' | 'FRESH' | 'FLORAL' | 'WARM_SPICY')[], full: number, extra: object = {}) =>
    db.product.create({
      data: {
        slug,
        name,
        collectionId,
        status: 'LIVE',
        scentFamily: family,
        quizFamilies: quiz,
        ...extra,
        variants: {
          create: [
            { sku: `${slug}-15`, kind: 'MINI', label: 'Mini 15 ml', sizeMl: 15, priceUgx: 35000, stockQty: stock, costUgx: 12000, packagingCostUgx: 3000 },
            { sku: `${slug}-full`, kind: 'FULL', label: 'Full bottle', priceUgx: full, stockQty: stock },
          ],
        },
      },
      include: { variants: true },
    })

  const gold = await mk('harpa-gold', 'Harpa Gold', signature.id, 'FLORAL', ['FLORAL'], 120000, { featured: true })
  const royal = await mk('harpa-royal', 'Harpa Royal', signature.id, 'SWEET', ['SWEET', 'WARM_SPICY'], 120000)
  const bloom = await mk('harpa-bloom', 'Harpa Bloom', classic.id, 'FLORAL', ['FLORAL'], 70000)
  const fresh = await mk('harpa-fresh', 'Harpa Fresh', classic.id, 'FRESH', ['FRESH'], 70000)
  const box = await db.product.create({
    data: {
      slug: 'gift-box',
      name: 'Gift Box · 3 minis',
      collectionId: mini.id,
      status: 'LIVE',
      variants: { create: [{ sku: 'GIFTBOX', kind: 'GIFT_BOX', label: 'Gift box · 3 minis', priceUgx: 100000, stockQty: stock }] },
    },
    include: { variants: true },
  })

  const kampala = await db.deliveryZone.create({
    data: { slug: 'kampala', name: 'Kampala Central', feeUgx: 5000, allowsCashOnDelivery: true, sortOrder: 1 },
  })
  const wakiso = await db.deliveryZone.create({
    data: { slug: 'wakiso', name: 'Wakiso, Entebbe, Mukono', feeUgx: 10000, allowsCashOnDelivery: false, sortOrder: 2 },
  })
  const upcountry = await db.deliveryZone.create({ data: { slug: 'upcountry', name: 'Upcountry (courier)', feeUgx: null, sortOrder: 3 } })
  for (const [method, label] of [
    ['MTN_MOMO', 'MTN MoMo'],
    ['AIRTEL_MONEY', 'Airtel Money'],
    ['CASH_ON_DELIVERY', 'Cash on delivery'],
    ['CARD', 'Card'],
  ] as const) {
    await db.paymentMethodConfig.create({ data: { method, label } })
  }
  const owner = await db.user.create({ data: { email: 'owner@test.local', name: 'Owner', role: 'OWNER', passwordHash: 'x' } })

  const v = (p: { variants: { kind: string; id: string }[] }, kind: string) => p.variants.find((x) => x.kind === kind)!.id
  return {
    gold, royal, bloom, fresh, box, kampala, wakiso, upcountry, owner,
    goldFull: v(gold, 'FULL'), goldMini: v(gold, 'MINI'), bloomMini: v(bloom, 'MINI'), royalMini: v(royal, 'MINI'), freshMini: v(fresh, 'MINI'),
    boxVariant: v(box, 'GIFT_BOX'),
  }
}

export function checkout(over: Record<string, unknown> = {}) {
  return {
    name: 'Sarah N.',
    phone: '0772 123 456',
    area: 'Ntinda, near Capital Shoppers',
    paymentMethod: 'CASH_ON_DELIVERY',
    idempotencyKey: randomUUID(),
    ...over,
  }
}

export const stockOf = async (variantId: string) =>
  (await db.productVariant.findUniqueOrThrow({ where: { id: variantId } })).stockQty
