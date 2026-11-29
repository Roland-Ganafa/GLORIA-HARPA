'use client'

import { useEffect, useState } from 'react'
import { getServerSession } from 'next-auth'
import StatsCard from '@/components/dashboard/StatsCard'
import RecentProducts from '@/components/dashboard/RecentProducts'
import LowStockAlert from '@/components/dashboard/LowStockAlert'

interface DashboardData {
  stats: {
    totalProducts: number
    inStockCount: number
    outOfStockCount: number
    lowStockCount: number
    totalOrders: number
    recentOrders: number
    categoryCount: number
  }
  lowStockProducts: Array<{
    id: string
    name: string
    quantity: number
  }>
  recentProducts: Array<{
    id: string
    name: string
    createdAt: string
    published: boolean
  }>
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/merchant/dashboard/overview')
        if (!response.ok) {
          throw new Error('Failed to fetch dashboard data')
        }
        const result = await response.json()
        setData(result.data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'An error occurred'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-white rounded-lg"></div>
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-white rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          Error: {error}
        </div>
      </div>
    )
  }

  if (!data) {
    return <div className="p-8">No data available</div>
  }

  return (
    <div className="p-8 space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-hero text-4xl mb-2">Dashboard</h1>
        <p className="text-brown-700">
          Welcome back! Here's an overview of your business.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          label="Total Products"
          value={data.stats.totalProducts}
          icon="📦"
        />
        <StatsCard
          label="In Stock"
          value={data.stats.inStockCount}
          icon="✅"
          color="green"
        />
        <StatsCard
          label="Low Stock"
          value={data.stats.lowStockCount}
          icon="⚠️"
          color="yellow"
        />
        <StatsCard
          label="Out of Stock"
          value={data.stats.outOfStockCount}
          icon="❌"
          color="red"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatsCard
          label="Total Enquiries"
          value={data.stats.totalOrders}
          icon="💬"
        />
        <StatsCard
          label="Recent Enquiries (7d)"
          value={data.stats.recentOrders}
          icon="📧"
        />
        <StatsCard
          label="Categories"
          value={data.stats.categoryCount}
          icon="🏷️"
        />
      </div>

      {/* Alerts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {data.lowStockProducts.length > 0 && (
            <LowStockAlert products={data.lowStockProducts} />
          )}
          <RecentProducts products={data.recentProducts} />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg p-6 shadow-sm h-fit">
          <h3 className="font-display text-lg mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <a
              href="/dashboard/products/new"
              className="block w-full px-4 py-2 bg-gold-500 text-white rounded-lg text-center hover:bg-gold-600 transition"
            >
              + Add Product
            </a>
            <a
              href="/dashboard/categories"
              className="block w-full px-4 py-2 border border-gold-500 text-gold-500 rounded-lg text-center hover:bg-gold-50 transition"
            >
              Manage Categories
            </a>
            <a
              href="/dashboard/inventory"
              className="block w-full px-4 py-2 border border-brown-300 text-brown-900 rounded-lg text-center hover:bg-cream-100 transition"
            >
              View Inventory
            </a>
            <a
              href="/dashboard/profile"
              className="block w-full px-4 py-2 border border-brown-300 text-brown-900 rounded-lg text-center hover:bg-cream-100 transition"
            >
              Edit Profile
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
