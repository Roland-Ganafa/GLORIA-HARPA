import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Validation schema for profile updates
const UpdateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email().optional(),
  location: z.string().optional(),
  website: z.string().url().optional(),
  logo: z.string().optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
})

export async function GET(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId
    if (!merchantId) {
      return Response.json(
        { error: 'Merchant ID not found in session' },
        { status: 400 }
      )
    }

    const merchant = await prisma.merchant.findUnique({
      where: { id: merchantId },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        phone: true,
        whatsapp: true,
        email: true,
        location: true,
        website: true,
        lowStockThreshold: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!merchant) {
      return Response.json(
        { error: 'Merchant not found' },
        { status: 404 }
      )
    }

    return Response.json({ success: true, data: merchant })
  } catch (error) {
    console.error('Error fetching merchant profile:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId
    if (!merchantId) {
      return Response.json(
        { error: 'Merchant ID not found in session' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const validated = UpdateProfileSchema.parse(body)

    const merchant = await prisma.merchant.update({
      where: { id: merchantId },
      data: validated,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logo: true,
        phone: true,
        whatsapp: true,
        email: true,
        location: true,
        website: true,
        lowStockThreshold: true,
        updatedAt: true,
      },
    })

    return Response.json({ success: true, data: merchant })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error updating merchant profile:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
