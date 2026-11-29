import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const merchant = await prisma.merchant.findFirst({
      where: {
        slug: 'gloria-harpa',
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        email: true,
        phone: true,
        whatsapp: true,
        location: true,
        website: true,
      },
    })

    if (!merchant) {
      return Response.json(
        { error: 'Merchant not found' },
        { status: 404 }
      )
    }

    return Response.json({
      success: true,
      data: merchant,
    })
  } catch (error) {
    console.error('Error fetching merchant:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
