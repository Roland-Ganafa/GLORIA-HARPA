import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    const categoryId = url.searchParams.get('categoryId')
    const priceMin = url.searchParams.get('priceMin')
    const priceMax = url.searchParams.get('priceMax')
    const search = url.searchParams.get('search')
    const sortBy = url.searchParams.get('sortBy') || 'newest' // newest, price-asc, price-desc, popular

    // Build filter
    let where: any = {
      merchant: { slug: 'gloria-harpa' },
      published: true,
      quantity: { gt: 0 },
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (priceMin || priceMax) {
      where.price = {}
      if (priceMin) {
        where.price.gte = parseInt(priceMin)
      }
      if (priceMax) {
        where.price.lte = parseInt(priceMax)
      }
    }

    // Build sort
    let orderBy: any = { createdAt: 'desc' }
    if (sortBy === 'price-asc') {
      orderBy = { price: 'asc' }
    } else if (sortBy === 'price-desc') {
      orderBy = { price: 'desc' }
    } else if (sortBy === 'popular') {
      orderBy = { name: 'asc' } // Placeholder - could be based on orders later
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          quantity: true,
          images: {
            select: { cloudinaryUrl: true, altText: true, sortOrder: true },
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
          category: { select: { name: true, slug: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ])

    return Response.json({
      success: true,
      meta: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      data: products,
    })
  } catch (error) {
    console.error('Error fetching products:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
