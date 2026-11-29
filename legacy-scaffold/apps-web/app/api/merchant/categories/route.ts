import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const CreateCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  image: z.string().url().optional(),
  sortOrder: z.number().int().default(0),
})

export async function GET(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId

    const categories = await prisma.category.findMany({
      where: { merchantId },
      orderBy: { sortOrder: 'asc' },
    })

    return Response.json({ success: true, data: categories })
  } catch (error) {
    console.error('Error fetching categories:', error)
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
    const validated = CreateCategorySchema.parse(body)

    // Create slug from name
    const slug = validated.name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]/g, '')

    const category = await prisma.category.create({
      data: {
        merchantId,
        slug,
        ...validated,
      },
    })

    return Response.json({ success: true, data: category }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating category:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
