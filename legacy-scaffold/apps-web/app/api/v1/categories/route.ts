import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const skip = (page - 1) * limit

    const categories = await prisma.category.findMany({
      where: {
        merchant: { slug: 'gloria-harpa' },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        image: true,
      },
      orderBy: { sortOrder: 'asc' },
      skip,
      take: limit,
    })

    const total = await prisma.category.count({
      where: {
        merchant: { slug: 'gloria-harpa' },
      },
    })

    return Response.json({
      success: true,
      meta: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      data: categories,
    })
  } catch (error) {
    console.error('Error fetching categories:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
