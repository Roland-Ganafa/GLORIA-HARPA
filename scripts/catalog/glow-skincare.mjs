// Adds the Glow Skincare range (supplier "Best selling products price list", Nov 2026).
//
//   Shop price = bottom of the supplier's recommended "Market Value" range (owner's choice).
//   Cost       = supplier price at the 24-piece tier (owner buys and resells).
//   Status     = COMING_SOON with zero stock until photos and stock are added in the admin.
//
// Safe to re-run: existing products/sizes are left exactly as the owner edited them.
// Usage: DATABASE_URL=... node scripts/catalog/glow-skincare.mjs
// Requires an explicit DATABASE_URL (no dev-file fallback), so it never writes to the wrong database by accident.

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL explicitly.')
  process.exit(1)
}
console.log(`Adding Glow Skincare to ${process.env.DATABASE_URL.replace(/\/\/[^@]*@/, '//***@')}`)
const { PrismaClient } = await import('@prisma/client')
const prisma = new PrismaClient()

// [slug, name, size label, ml (null for grams), shop price, cost at 24 pcs, supplier 50+ price, description]
const RANGE = [
  ['glow-oil-vitamin-e', 'Glow Oil with Vitamin E', '100 ml', 100, 50000, 25000, 23000, 'Body oil with vitamin E. 100 ml.'],
  ['glow-soap-turmeric', 'Glow Soap with Turmeric', '100 g', null, 25000, 15000, 13000, 'Turmeric bar soap. 100 g.'],
  ['glow-soap-goat-milk-tea-tree-lavender', 'Glow Soap with Goat Milk, Tea Tree & Lavender', '100 g', null, 25000, 15000, 13000, 'Bar soap with goat milk, tea tree and lavender. 100 g.'],
  ['glow-lotion-niacinamide-vitamin-e', 'Glow Lotion with Niacinamide & Vitamin E', '250 ml', 250, 60000, 32000, 30000, 'Body lotion with niacinamide and vitamin E. 250 ml.'],
  ['brightening-lotion', 'Brightening Lotion (Kojic Acid, Alpha Arbutin & Niacinamide)', '250 ml', 250, 100000, 50000, 45000, 'Body lotion with kojic acid, alpha arbutin and niacinamide. 250 ml.'],
  ['glow-foaming-coffee-turmeric-body-scrub', 'Glow Foaming Coffee & Turmeric Body Scrub', '250 g', null, 40000, 21000, 19000, 'Foaming body scrub with coffee and turmeric. 250 g.'],
  ['glow-foaming-turmeric-body-scrub', 'Glow Foaming Turmeric Body Scrub', '250 g', null, 40000, 21000, 19000, 'Foaming body scrub with turmeric. 250 g.'],
  ['brightening-face-cream', 'Brightening Face Cream (Kojic Acid, Alpha Arbutin & Niacinamide)', '100 g', null, 50000, 25000, 22000, 'Face cream with kojic acid, alpha arbutin and niacinamide. 100 g.'],
  ['natural-even-skin-glow-face-cream', 'Natural & Even Skin Glow Face Cream with Niacinamide', '100 g', null, 40000, 20000, 18000, 'Face cream with niacinamide. 100 g.'],
  ['glow-turmeric-body-wash', 'Glow Turmeric Body Wash', '250 ml', 250, 50000, 25000, 22000, 'Turmeric body wash. 250 ml.'],
]

const sku = (slug) => `GLOW-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}`.slice(0, 60)

async function main() {
  const maxOrder = await prisma.collection.aggregate({ _max: { sortOrder: true } })
  const collection = await prisma.collection.upsert({
    where: { slug: 'glow-skincare' },
    create: {
      slug: 'glow-skincare',
      name: 'Glow Skincare',
      eyebrow: 'Skin that glows',
      tagline: 'Oils, lotions, soaps and scrubs',
      description: 'Body and face care to go with your scent.',
      sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
    },
    update: {},
  })

  let created = 0
  for (const [i, [slug, name, label, ml, price, cost, cost50, description]] of RANGE.entries()) {
    const existing = await prisma.product.findUnique({ where: { slug } })
    if (existing) {
      console.log(`  exists, left as is: ${name}`)
      continue
    }
    await prisma.product.create({
      data: {
        slug,
        name,
        collectionId: collection.id,
        status: 'COMING_SOON',
        description,
        sortOrder: 100 + i,
        variants: {
          create: {
            sku: sku(slug),
            kind: 'OTHER',
            label,
            sizeMl: ml,
            sizeConfirmed: true,
            priceUgx: price,
            priceConfirmed: true,
            costUgx: cost, // 24-piece supplier price; 50+ pieces is cheaper (see log)
            stockQty: 0,
          },
        },
      },
    })
    created++
    console.log(`  added: ${name} · ${label} · UGX ${price.toLocaleString()} (cost ${cost.toLocaleString()}, ${cost50.toLocaleString()} at 50+)`)
  }
  console.log(`Done: ${created} added, ${RANGE.length - created} already there. Collection "${collection.name}".`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
