import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const UpdateCategorySchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  image: z.string().url().optional(),
  sortOrder: z.number().int().optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId
    const body = await request.json()
    const validated = UpdateCategorySchema.parse(body)

    // Check ownership
    const existingCategory = await prisma.category.findFirst({
      where: { id: params.id, merchantId },
    })

    if (!existingCategory) {
      return Response.json({ error: 'Category not found' }, { status: 404 })
    }

    const category = await prisma.category.update({
      where: { id: params.id },
      data: validated,
    })

    return Response.json({ success: true, data: category })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error updating category:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId

    // Check ownership
    const existingCategory = await prisma.category.findFirst({
      where: { id: params.id, merchantId },
    })

    if (!existingCategory) {
      return Response.json({ error: 'Category not found' }, { status: 404 })
    }

    // Check if category has products
    const productCount = await prisma.product.count({
      where: { categoryId: params.id },
    })

    if (productCount > 0) {
      return Response.json(
        {
          error: 'Cannot delete category with products',
          details: `This category has ${productCount} product(s)`,
        },
        { status: 400 }
      )
    }

    await prisma.category.delete({
      where: { id: params.id },
    })

    return Response.json({ success: true, message: 'Category deleted' })
  } catch (error) {
    console.error('Error deleting category:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
