import { getServerSession } from 'next-auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const session = await getServerSession()

    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const merchantId = (session.user as any).merchantId

    // Fetch merchant data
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

    // Get all products for inventory stats
    const products = await prisma.product.findMany({
      where: { merchantId, published: true },
      select: { id: true, quantity: true, name: true },
    })

    // Calculate inventory statistics
    const totalProducts = products.length
    const inStockCount = products.filter((p) => p.quantity > 0).length
    const outOfStockCount = products.filter((p) => p.quantity === 0).length
    const lowStockCount = products.filter(
      (p) => p.quantity > 0 && p.quantity <= merchant.lowStockThreshold
    ).length
    const lowStockProducts = products
      .filter((p) => p.quantity > 0 && p.quantity <= merchant.lowStockThreshold)
      .slice(0, 5)

    // Get recent products
    const recentProducts = await prisma.product.findMany({
      where: { merchantId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, name: true, createdAt: true, published: true },
    })

    // Get total enquiries/orders
    const totalOrders = await prisma.order.count({
      where: { merchantId },
    })
    const recentOrders = await prisma.order.count({
      where: {
        merchantId,
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
        },
      },
    })

    // Get category count
    const categoryCount = await prisma.category.count({
      where: { merchantId },
    })

    return Response.json({
      success: true,
      data: {
        stats: {
          totalProducts,
          inStockCount,
          outOfStockCount,
          lowStockCount,
          totalOrders,
          recentOrders,
          categoryCount,
        },
        lowStockProducts,
        recentProducts,
      },
    })
  } catch (error) {
    console.error('Error fetching dashboard overview:', error)
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
