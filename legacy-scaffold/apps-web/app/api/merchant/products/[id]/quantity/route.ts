import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const UpdateQuantitySchema = z.object({
  quantity: z.number().int().min(0),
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
    const { quantity } = UpdateQuantitySchema.parse(body)

    // Check ownership
    const existingProduct = await prisma.product.findFirst({
      where: { id: params.id, merchantId },
    })

    if (!existingProduct) {
      return Response.json({ error: 'Product not found' }, { status: 404 })
    }

    const product = await prisma.product.update({
      where: { id: params.id },
      data: { quantity },
    })

    return Response.json({ success: true, data: product })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error updating quantity:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
