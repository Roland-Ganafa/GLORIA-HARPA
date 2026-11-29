import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function hashPassword(password: string) {
  return bcrypt.hash(password, 10)
}

const GLORIA_HARPA_ID = 'gloria-harpa'

async function main() {
  console.log('🌱 Starting database seed...')

  try {
    // Delete existing data
    await prisma.order.deleteMany({})
    await prisma.plugIntegration.deleteMany({})
    await prisma.productImage.deleteMany({})
    await prisma.product.deleteMany({})
    await prisma.category.deleteMany({})
    await prisma.user.deleteMany({})
    await prisma.merchant.deleteMany({})

    // Create Merchant
    const merchant = await prisma.merchant.create({
      data: {
        id: GLORIA_HARPA_ID,
        name: 'GLORIA HARPA',
        slug: 'gloria-harpa',
        description:
          'Premium ladies handbags and essential oil perfumes from Kampala, Uganda',
        email: 'hello@gloriaharpa.ug',
        phone: '+256 700 000 000',
        whatsapp: '+256 700 000 000',
        location: 'Kampala, Uganda',
        website: 'https://gloriaharpa.ug',
        lowStockThreshold: 2,
      },
    })

    console.log('✅ Created merchant:', merchant.name)

    // Create User (Admin)
    const passwordHash = await hashPassword('GloriaHarpa123!')
    const user = await prisma.user.create({
      data: {
        merchantId: merchant.id,
        email: 'admin@gloriaharpa.ug',
        passwordHash,
        name: 'Gloria Admin',
        role: 'admin',
        isActive: true,
      },
    })

    console.log('✅ Created user:', user.email)

    // Create Categories
    const categories = await Promise.all([
      // Bags
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Handbags',
          slug: 'handbags',
          description: 'Elegant leather handbags for everyday luxury',
          sortOrder: 1,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Tote Bags',
          slug: 'tote-bags',
          description: 'Spacious and stylish tote bags',
          sortOrder: 2,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Crossbody Bags',
          slug: 'crossbody-bags',
          description: 'Practical crossbody bags for on-the-go elegance',
          sortOrder: 3,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Shoulder Bags',
          slug: 'shoulder-bags',
          description: 'Sophisticated shoulder bags',
          sortOrder: 4,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Clutches',
          slug: 'clutches',
          description: 'Evening clutches for special occasions',
          sortOrder: 5,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Mini Bags',
          slug: 'mini-bags',
          description: 'Compact mini bags with maximum style',
          sortOrder: 6,
        },
      }),
      // Perfumes
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Oil Perfumes',
          slug: 'oil-perfumes',
          description: 'Premium concentrated oil perfumes',
          sortOrder: 7,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: "Women's Fragrances",
          slug: 'womens-fragrances',
          description: 'Luxurious fragrances for the modern woman',
          sortOrder: 8,
        },
      }),
      prisma.category.create({
        data: {
          merchantId: merchant.id,
          name: 'Unisex Fragrances',
          slug: 'unisex-fragrances',
          description: 'Versatile fragrances for everyone',
          sortOrder: 9,
        },
      }),
    ])

    console.log('✅ Created', categories.length, 'categories')

    // Sample Products Data
    const productsData = [
      // Handbags
      {
        name: 'Classic Leather Handbag',
        slug: 'classic-leather-handbag',
        categoryId: categories[0].id,
        description:
          'Timeless genuine leather handbag with gold accents. Perfect for everyday elegance.',
        price: 8500000, // UGX 85,000
        quantity: 4,
        sku: 'GH-HB-001',
        color: 'Brown',
        size: 'Medium',
      },
      {
        name: 'Elegant Shoulder Bag',
        slug: 'elegant-shoulder-bag',
        categoryId: categories[3].id,
        description:
          'Premium shoulder bag crafted from soft Italian leather with adjustable strap.',
        price: 6500000, // UGX 65,000
        quantity: 8,
        sku: 'GH-SB-001',
        color: 'Cream',
        size: 'Large',
      },
      {
        name: 'Business Tote',
        slug: 'business-tote',
        categoryId: categories[1].id,
        description:
          'Spacious tote designed for the professional woman. Multiple compartments for organization.',
        price: 7200000, // UGX 72,000
        quantity: 6,
        sku: 'GH-TB-001',
        color: 'Black',
        size: 'Large',
      },
      {
        name: 'Crossbody Travel Bag',
        slug: 'crossbody-travel-bag',
        categoryId: categories[2].id,
        description:
          'Practical crossbody bag ideal for travel and everyday adventures.',
        price: 5500000, // UGX 55,000
        quantity: 10,
        sku: 'GH-CB-001',
        color: 'Tan',
        size: 'Medium',
      },
      {
        name: 'Evening Clutch',
        slug: 'evening-clutch',
        categoryId: categories[4].id,
        description:
          'Sophisticated evening clutch perfect for special occasions and formal events.',
        price: 4500000, // UGX 45,000
        quantity: 12,
        sku: 'GH-EC-001',
        color: 'Gold',
        size: 'Small',
      },
      {
        name: 'Compact Mini Satchel',
        slug: 'compact-mini-satchel',
        categoryId: categories[5].id,
        description:
          'Adorable mini satchel with premium leather and gold hardware.',
        price: 3800000, // UGX 38,000
        quantity: 15,
        sku: 'GH-MS-001',
        color: 'Brown',
        size: 'Extra Small',
      },

      // Perfumes
      {
        name: 'Luxury Oil Perfume - Rose',
        slug: 'luxury-oil-perfume-rose',
        categoryId: categories[6].id,
        description:
          'Premium concentrated rose oil perfume. Long-lasting and luxurious fragrance.',
        price: 4500000, // UGX 45,000
        quantity: 12,
        sku: 'GH-OP-001',
        color: 'Rose',
        size: '10ml',
      },
      {
        name: 'Luxury Oil Perfume - Jasmine',
        slug: 'luxury-oil-perfume-jasmine',
        categoryId: categories[6].id,
        description:
          'Exquisite jasmine oil perfume with exotic notes. Premium quality.',
        price: 4500000, // UGX 45,000
        quantity: 14,
        sku: 'GH-OP-002',
        color: 'Jasmine',
        size: '10ml',
      },
      {
        name: 'Exotic Oud Perfume Oil',
        slug: 'exotic-oud-perfume-oil',
        categoryId: categories[6].id,
        description:
          'Rare oud-based perfume oil with rich, sophisticated notes.',
        price: 5500000, // UGX 55,000
        quantity: 8,
        sku: 'GH-OP-003',
        color: 'Oud',
        size: '10ml',
      },
      {
        name: 'Women\'s Signature Fragrance',
        slug: 'womens-signature-fragrance',
        categoryId: categories[7].id,
        description:
          'Gloria Harpa\'s signature fragrance for the modern, elegant woman.',
        price: 5800000, // UGX 58,000
        quantity: 10,
        sku: 'GH-WF-001',
        color: 'Multi',
        size: '50ml',
      },
      {
        name: 'Floral Elegance Spray',
        slug: 'floral-elegance-spray',
        categoryId: categories[7].id,
        description:
          'Light floral fragrance perfect for daytime wear.',
        price: 4800000, // UGX 48,000
        quantity: 11,
        sku: 'GH-WF-002',
        color: 'Floral',
        size: '50ml',
      },
      {
        name: 'Unisex Oud & Sandalwood',
        slug: 'unisex-oud-sandalwood',
        categoryId: categories[8].id,
        description:
          'Warm and woody fragrance suitable for anyone who appreciates subtle luxury.',
        price: 6200000, // UGX 62,000
        quantity: 7,
        sku: 'GH-UF-001',
        color: 'Woody',
        size: '50ml',
      },
      {
        name: 'Unisex Citrus Blend',
        slug: 'unisex-citrus-blend',
        categoryId: categories[8].id,
        description:
          'Fresh and invigorating citrus fragrance for everyday confidence.',
        price: 4200000, // UGX 42,000
        quantity: 16,
        sku: 'GH-UF-002',
        color: 'Citrus',
        size: '50ml',
      },

      // Additional products for variety
      {
        name: 'Burgundy Leather Clutch',
        slug: 'burgundy-leather-clutch',
        categoryId: categories[4].id,
        description: 'Deep burgundy leather evening clutch with elegant clasp.',
        price: 5000000, // UGX 50,000
        quantity: 5,
        sku: 'GH-EC-002',
        color: 'Burgundy',
        size: 'Small',
      },
      {
        name: 'Gold Crossbody Evening',
        slug: 'gold-crossbody-evening',
        categoryId: categories[2].id,
        description: 'Glamorous gold leather crossbody bag for evening events.',
        price: 6800000, // UGX 68,000
        quantity: 4,
        sku: 'GH-CB-002',
        color: 'Gold',
        size: 'Medium',
      },
      {
        name: 'Premium Rose Oil - Travel Size',
        slug: 'premium-rose-oil-travel',
        categoryId: categories[6].id,
        description: 'Travel-friendly rose oil perfume in convenient size.',
        price: 2800000, // UGX 28,000
        quantity: 20,
        sku: 'GH-OP-004',
        color: 'Rose',
        size: '5ml',
      },
      {
        name: 'Leather Hobo Bag',
        slug: 'leather-hobo-bag',
        categoryId: categories[0].id,
        description: 'Relaxed yet refined hobo bag in soft leather.',
        price: 7800000, // UGX 78,000
        quantity: 3,
        sku: 'GH-HB-002',
        color: 'Cream',
        size: 'Large',
      },
      {
        name: 'Women\'s Evening Fragrance',
        slug: 'womens-evening-fragrance',
        categoryId: categories[7].id,
        description: 'Sophisticated evening fragrance with deeper notes.',
        price: 6500000, // UGX 65,000
        quantity: 9,
        sku: 'GH-WF-003',
        color: 'Multi',
        size: '50ml',
      },
    ]

    // Create Products
    const products = await Promise.all(
      productsData.map((product) =>
        prisma.product.create({
          data: {
            merchantId: merchant.id,
            ...product,
            published: true,
            availableOnPlug: true,
          },
        })
      )
    )

    console.log('✅ Created', products.length, 'products')

    // Create Plug Integration
    const apiKeyHash = await hashPassword(GLORIA_HARPA_ID + '-api-key')
    const plugIntegration = await prisma.plugIntegration.create({
      data: {
        merchantId: merchant.id,
        status: 'connected',
        apiKeyHash,
        productsVisibleCount: products.length,
        categoriesVisibleCount: categories.length,
        lastSyncAt: new Date(),
      },
    })

    console.log('✅ Created Plug Integration:', plugIntegration.status)

    console.log('\n🎉 Database seed completed successfully!')
  } catch (error) {
    console.error('❌ Seed error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

main()
