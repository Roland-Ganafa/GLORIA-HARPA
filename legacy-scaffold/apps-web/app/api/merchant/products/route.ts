import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const CreateProductSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().int().positive(),
  quantity: z.number().int().min(0).default(0),
  sku: z.string().min(1),
  color: z.string().optional(),
  size: z.string().optional(),
  published: z.boolean().default(false),
  availableOnPlug: z.boolean().default(false),
  images: z
    .array(
      z.object({
        cloudinaryUrl: z.string().url(),
        altText: z.string().optional(),
      })
    )
    .optional(),
})

export async function GET(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: { merchantId },
        include: { images: { orderBy: { sortOrder: 'asc' } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.product.count({ where: { merchantId } }),
    ])

    const pages = Math.ceil(total / limit)

    return Response.json({
      success: true,
      meta: { page, limit, total, pages },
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

export async function POST(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId
    const body = await request.json()
    const validated = CreateProductSchema.parse(body)

    // Create slug from name
    const slug = validated.name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]/g, '')

    const product = await prisma.product.create({
      data: {
        merchantId,
        slug,
        ...validated,
        images: validated.images
          ? {
              create: validated.images.map((img, idx) => ({
                cloudinaryUrl: img.cloudinaryUrl,
                altText: img.altText || validated.name,
                sortOrder: idx,
              })),
            }
          : undefined,
      },
      include: { images: true },
    })

    return Response.json({ success: true, data: product }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating product:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
