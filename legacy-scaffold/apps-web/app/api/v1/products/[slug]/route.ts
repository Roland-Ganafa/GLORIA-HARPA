import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const product = await prisma.product.findFirst({
      where: {
        slug: params.slug,
        merchant: { slug: 'gloria-harpa' },
        published: true,
      },
      include: {
        images: {
          select: {
            id: true,
            cloudinaryUrl: true,
            altText: true,
            sortOrder: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    })

    if (!product) {
      return Response.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Get related products (same category, excluding this product)
    const relatedProducts = await prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        published: true,
        quantity: { gt: 0 },
        merchant: { slug: 'gloria-harpa' },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        images: {
          select: { cloudinaryUrl: true },
          take: 1,
        },
      },
      take: 4,
    })

    return Response.json({
      success: true,
      data: {
        product,
        related: relatedProducts,
      },
    })
  } catch (error) {
    console.error('Error fetching product:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
