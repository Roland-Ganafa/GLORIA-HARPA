import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')
    const status = url.searchParams.get('status') // 'in-stock' | 'low-stock' | 'out-of-stock'
    const skip = (page - 1) * limit

    const merchant = await prisma.merchant.findUnique({
      where: { id: merchantId },
      select: { lowStockThreshold: true },
    })

    if (!merchant) {
      return Response.json(
        { error: 'Merchant not found' },
        { status: 404 }
      )
    }

    // Build filter
    let where: any = { merchantId, published: true }

    if (status === 'out-of-stock') {
      where.quantity = 0
    } else if (status === 'low-stock') {
      where.quantity = {
        gt: 0,
        lte: merchant.lowStockThreshold,
      }
    } else if (status === 'in-stock') {
      where.quantity = {
        gt: merchant.lowStockThreshold,
      }
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          sku: true,
          quantity: true,
          price: true,
          category: { select: { name: true } },
        },
        orderBy: { quantity: 'asc' },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ])

    // Add status to each product
    const productsWithStatus = products.map((p) => ({
      ...p,
      status:
        p.quantity === 0
          ? 'out-of-stock'
          : p.quantity <= merchant.lowStockThreshold
            ? 'low-stock'
            : 'in-stock',
    }))

    const pages = Math.ceil(total / limit)

    return Response.json({
      success: true,
      meta: { page, limit, total, pages },
      data: productsWithStatus,
    })
  } catch (error) {
    console.error('Error fetching inventory:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
