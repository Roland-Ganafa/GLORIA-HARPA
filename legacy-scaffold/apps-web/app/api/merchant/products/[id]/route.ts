import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const UpdateProductSchema = z.object({
  categoryId: z.string().optional(),
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  price: z.number().int().positive().optional(),
  quantity: z.number().int().min(0).optional(),
  color: z.string().optional(),
  size: z.string().optional(),
  published: z.boolean().optional(),
  availableOnPlug: z.boolean().optional(),
})

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId

    const product = await prisma.product.findFirst({
      where: { id: params.id, merchantId },
      include: { images: { orderBy: { sortOrder: 'asc' } } },
    })

    if (!product) {
      return Response.json({ error: 'Product not found' }, { status: 404 })
    }

    return Response.json({ success: true, data: product })
  } catch (error) {
    console.error('Error fetching product:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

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
    const validated = UpdateProductSchema.parse(body)

    // Check ownership
    const existingProduct = await prisma.product.findFirst({
      where: { id: params.id, merchantId },
    })

    if (!existingProduct) {
      return Response.json({ error: 'Product not found' }, { status: 404 })
    }

    const product = await prisma.product.update({
      where: { id: params.id },
      data: validated,
      include: { images: { orderBy: { sortOrder: 'asc' } } },
    })

    return Response.json({ success: true, data: product })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error updating product:', error)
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
    const existingProduct = await prisma.product.findFirst({
      where: { id: params.id, merchantId },
    })

    if (!existingProduct) {
      return Response.json({ error: 'Product not found' }, { status: 404 })
    }

    await prisma.product.delete({
      where: { id: params.id },
    })

    return Response.json({ success: true, message: 'Product deleted' })
  } catch (error) {
    console.error('Error deleting product:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
