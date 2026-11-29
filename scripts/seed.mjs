// Seeds reference content from the Gloria Harpa Website Design Book v1.
// Safe to re-run: existing records are left as the owner edited them.
//
// Every price, fee and size here is a PLANNING value from the design book and is
// stored with priceConfirmed / feeConfirmed / sizeConfirmed = false.
// Fragrance notes are left empty until sample testing confirms them.
//
// SEED_DEMO_DATA=true  -> products go LIVE with demo stock so the shop can be tested locally.
// otherwise            -> products are COMING_SOON with zero stock (launch-safe).
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envFile = path.join(root, 'apps/web/.env.development.local')
// Only fall back to the local dev settings when no database was given explicitly.
// Otherwise a production seed could inherit SEED_DEMO_DATA=true or the dev admin password.
if (!process.env.DATABASE_URL && existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/)
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2]
  }
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set.')
  process.exit(1)
}
console.log(`Seeding ${process.env.DATABASE_URL.replace(/\/\/[^@]*@/, '//***@')}`)

// Imported after the env is resolved so Prisma's own .env loading cannot swap the database.
const { PrismaClient } = await import('@prisma/client')
const prisma = new PrismaClient()
const demo = process.env.SEED_DEMO_DATA === 'true'

async function upsertSetting(key, value) {
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: {} })
}

async function main() {
  // ── Settings (owner fills in the blanks in Admin → Settings)
  await upsertSetting('store', {
    name: 'Gloria Harpa',
    domain: 'gloriaharpa.store',
    location: 'Kampala, Uganda',
    email: '',
    phone: '',
  })
  await upsertSetting('whatsapp', { number: '' }) // business WhatsApp number, to be confirmed
  await upsertSetting('social', { tiktok: '', instagram: '' }) // handles to be confirmed
  await upsertSetting('notifications', {
    smsEnabled: true,
    whatsappEnabled: true,
    notifyOn: ['CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED', 'PAYMENT_CONFIRMED'],
  })
  await upsertSetting('stock', { defaultReorderLevel: 3 })

  // ── Collections
  const collections = [
    { slug: 'signature', name: 'Signature', eyebrow: 'For the boss lady', tagline: 'Oud, musk and spice for big days', sortOrder: 1 },
    { slug: 'classic', name: 'Classic', eyebrow: 'Every day', tagline: 'Soft, fresh and sweet everyday scents', sortOrder: 2 },
    { slug: 'mini-travel', name: 'Mini & Travel', eyebrow: 'Try or gift', tagline: '15 ml minis, body mists, gift boxes', sortOrder: 3 },
  ]
  const col = {}
  for (const c of collections) {
    col[c.slug] = await prisma.collection.upsert({ where: { slug: c.slug }, create: c, update: {} })
  }

  const status = demo ? 'LIVE' : 'COMING_SOON'
  const stock = (n) => (demo ? n : 0)
  const mini = (sku) => ({
    sku, kind: 'MINI', label: 'Mini 15 ml', sizeMl: 15, sizeConfirmed: true,
    priceUgx: 35000, priceConfirmed: false, stockQty: stock(12), sortOrder: 1,
  })
  const full = (sku, price, note) => ({
    sku, kind: 'FULL', label: 'Full bottle', sizeMl: null, sizeConfirmed: false,
    priceUgx: price, priceConfirmed: false, priceNote: note ?? null, stockQty: stock(10), sortOrder: 2,
  })

  const products = [
    {
      slug: 'harpa-gold', name: 'Harpa Gold', collection: 'signature', featured: true, badge: 'Boss pick', sortOrder: 1,
      moodLine: 'The scent for the meeting you walk into like you own the building.',
      description: 'It matches how you want to feel: noticed, confident and put together.',
      scentFamily: 'FLORAL', scentFamilyLabel: 'Floral + musk', quizFamilies: ['FLORAL'],
      strength: 'BALANCED',
      madeFor: 'Working women who want one signature scent for meetings, events and special days.',
      occasionTags: ['Work', 'Events'], vibeTags: [],
      variants: [mini('GH-GOLD-15'), full('GH-GOLD-FULL', 120000, 'Plan range 120k–150k')],
    },
    {
      slug: 'harpa-royal', name: 'Harpa Royal', collection: 'signature', featured: true, sortOrder: 2,
      scentFamily: 'SWEET', scentFamilyLabel: 'Sweet vanilla + oud', quizFamilies: ['SWEET', 'WARM_SPICY'],
      occasionTags: ['Events', 'Gifting'], vibeTags: ['sweet', 'bold', 'date night'],
      variants: [mini('GH-ROYAL-15'), full('GH-ROYAL-FULL', 120000, 'Plan range 120k–150k')],
    },
    {
      slug: 'harpa-bloom', name: 'Harpa Bloom', collection: 'classic', sortOrder: 3,
      scentFamily: 'FLORAL', scentFamilyLabel: 'Soft + feminine', quizFamilies: ['FLORAL'],
      occasionTags: [], vibeTags: [],
      variants: [mini('GH-BLOOM-15'), full('GH-BLOOM-FULL', 70000)],
    },
    {
      slug: 'harpa-fresh', name: 'Harpa Fresh', collection: 'classic', sortOrder: 4,
      scentFamily: 'FRESH', scentFamilyLabel: 'Citrus + clean', quizFamilies: ['FRESH'],
      occasionTags: [], vibeTags: [],
      variants: [mini('GH-FRESH-15'), full('GH-FRESH-FULL', 70000)],
    },
    {
      slug: 'gift-box-3-minis', name: 'Gift Box · 3 minis', collection: 'mini-travel', sortOrder: 5,
      moodLine: 'Pick any three scents.',
      description: 'Three 15 ml minis of your choice, sealed and packed in the Gloria Harpa gift box with ribbon.',
      quizFamilies: [], occasionTags: ['Gifting'], vibeTags: [],
      variants: [{
        sku: 'GH-GIFTBOX-3', kind: 'GIFT_BOX', label: 'Gift box · 3 minis', sizeMl: null, sizeConfirmed: false,
        priceUgx: 100000, priceConfirmed: false, priceNote: 'From UGX 100,000', stockQty: stock(6), sortOrder: 1,
      }],
    },
  ]

  for (const p of products) {
    const exists = await prisma.product.findUnique({ where: { slug: p.slug } })
    if (exists) continue
    const { variants, collection, ...data } = p
    await prisma.product.create({
      data: {
        ...data,
        status,
        collectionId: col[collection].id,
        variants: {
          create: variants.map((v) => ({
            ...v,
            stockMovements: v.stockQty
              ? { create: { delta: v.stockQty, balance: v.stockQty, reason: 'RESTOCK', note: 'Demo stock (seed)' } }
              : undefined,
          })),
        },
      },
    })
  }

  // ── Delivery zones (planning fees — confirm with couriers)
  const zones = [
    { slug: 'kampala-central', name: 'Kampala Central', description: 'Same or next day', etaText: 'Same or next day',
      feeUgx: 5000, allowsCashOnDelivery: true, sortOrder: 1 },
    { slug: 'wakiso-entebbe-mukono', name: 'Wakiso, Entebbe, Mukono', description: '1–2 days', etaText: 'About 1–2 days',
      areas: 'Wakiso, Entebbe, Mukono', feeUgx: 10000, allowsCashOnDelivery: false, sortOrder: 2 },
    { slug: 'upcountry', name: 'Upcountry (courier)', description: 'We confirm the fee on WhatsApp', etaText: 'Depends on courier',
      feeUgx: null, allowsCashOnDelivery: false, sortOrder: 3 },
  ]
  for (const z of zones) {
    await prisma.deliveryZone.upsert({ where: { slug: z.slug }, create: { ...z, feeConfirmed: false }, update: {} })
  }

  const methods = [
    { method: 'MTN_MOMO', label: 'MTN MoMo', description: 'Approve the prompt on your phone', sortOrder: 1 },
    { method: 'AIRTEL_MONEY', label: 'Airtel Money', description: 'Approve the prompt on your phone', sortOrder: 2 },
    { method: 'CASH_ON_DELIVERY', label: 'Cash on delivery', description: 'Kampala only', sortOrder: 3 },
    { method: 'CARD', label: 'Card', description: 'Visa or Mastercard', sortOrder: 4 },
  ]
  for (const m of methods) {
    await prisma.paymentMethodConfig.upsert({ where: { method: m.method }, create: m, update: {} })
  }

  // ── Information pages (owner completes the parts marked "to be confirmed")
  const pages = [
    {
      slug: 'promise', title: 'Our promise', isPlaceholder: false,
      body: `Every Gloria Harpa bottle reaches you sealed. If the seal is broken when it arrives, don't accept it. Tell us on WhatsApp and we'll sort it out.

## What you can count on
- Sealed bottles, every time.
- Clear prices. The delivery fee is shown before you pay.
- A real person on WhatsApp if you need help.
- Pay the way you like: MTN MoMo, Airtel Money, card, or cash on delivery in Kampala.

## Can't smell through a screen?
We describe how each scent feels before we list what's in it. Not sure yet? Take the scent quiz, or start with a 15 ml mini.`,
    },
    {
      slug: 'delivery', title: 'Delivery zones and fees', isPlaceholder: true,
      body: `We deliver across Kampala and send orders upcountry by courier. Your delivery fee is always shown before you pay.

## Upcountry
We confirm the courier fee with you on WhatsApp before you pay for it.

## Good to know
- Cash on delivery is available in Kampala only.
- We'll text or WhatsApp you a link to track your order. No account needed.`,
    },
    {
      slug: 'faq', title: 'Returns and FAQ', isPlaceholder: true,
      body: `## Returns
Our returns policy is being finalised. Until then, if anything is wrong with your order, message us on WhatsApp and we'll help.

## Do I need an account?
No. Checkout takes your name, phone number and delivery details. That's it.

## How do I pay?
MTN MoMo, Airtel Money, card, or cash on delivery in Kampala.

## How do I track my order?
We send you a tracking link by SMS or WhatsApp. It opens without a login.

## I can't decide on a scent.
Take the scent quiz, or start with a 15 ml mini.`,
    },
    {
      slug: 'about', title: 'About Gloria Harpa', isPlaceholder: true,
      body: `Gloria Harpa is a Kampala perfume brand that makes premium-feeling fragrance affordable.

## Our founder's story
Coming soon.`,
    },
    {
      slug: 'resellers', title: 'Sell Gloria Harpa', isPlaceholder: true,
      body: `Buying in quantity for your shop, salon or side hustle? Apply to become a Gloria Harpa reseller.

## How it works
- Apply with your details below.
- We review your application and get back to you.
- Approved resellers get a login to see wholesale prices and send bulk orders.`,
    },
  ]
  for (const pg of pages) {
    await prisma.contentPage.upsert({ where: { slug: pg.slug }, create: pg, update: {} })
  }

  for (const provider of ['yoplug', 'payments', 'sms', 'whatsapp']) {
    await prisma.integrationState.upsert({ where: { provider }, create: { provider }, update: {} })
  }

  // ── Owner account
  const email = (process.env.SEED_ADMIN_EMAIL || 'owner@gloriaharpa.store').toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (!existing) {
    let password = process.env.SEED_ADMIN_PASSWORD
    let generated = false
    if (!password) {
      password = crypto.randomBytes(12).toString('base64url')
      generated = true
    }
    await prisma.user.create({
      data: { email, name: 'Owner', role: 'OWNER', passwordHash: await bcrypt.hash(password, 12) },
    })
    console.log(`Owner account created: ${email}`)
    if (generated) console.log(`Generated password (shown once — change it after signing in): ${password}`)
  }

  console.log(`Seed complete (${demo ? 'DEMO: products live with demo stock' : 'launch-safe: products coming soon, zero stock'}).`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
