'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import InventoryTable from '@/components/dashboard/InventoryTable'

interface InventoryItem {
  id: string
  name: string
  sku: string
  quantity: number
  price: number
  status: 'in-stock' | 'low-stock' | 'out-of-stock'
  category: {
    name: string
  }
}

interface InventoryResponse {
  meta: {
    page: number
    limit: number
    total: number
    pages: number
  }
  data: InventoryItem[]
}

function InventoryContent() {
  const searchParams = useSearchParams()
  const statusFilter = searchParams?.get('status') || ''

  const [items, setItems] = useState<InventoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState<any>(null)

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        setLoading(true)
        const query = new URLSearchParams({
          page: page.toString(),
          limit: '50',
          ...(statusFilter && { status: statusFilter }),
        })
        const response = await fetch(`/api/merchant/inventory?${query}`)
        if (!response.ok) {
          throw new Error('Failed to fetch inventory')
        }
        const result: InventoryResponse = await response.json()
        setItems(result.data)
        setMeta(result.meta)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchInventory()
  }, [page, statusFilter])

  const statusLabel = {
    'in-stock': 'In Stock',
    'low-stock': 'Low Stock',
    'out-of-stock': 'Out of Stock',
    '': 'All Items',
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-hero text-4xl mb-2">Inventory Management</h1>
        <p className="text-brown-700">
          Monitor stock levels and manage reorders
        </p>
      </div>

      {/* Filter Buttons */}
      <div className="mb-6 flex gap-2 flex-wrap">
        <a
          href="/dashboard/inventory"
          className={`px-4 py-2 rounded-lg font-body text-sm transition ${
            !statusFilter
              ? 'bg-gold-500 text-white'
              : 'bg-cream-100 text-brown-700 hover:bg-cream-200'
          }`}
        >
          All Items
        </a>
        <a
          href="/dashboard/inventory?status=in-stock"
          className={`px-4 py-2 rounded-lg font-body text-sm transition ${
            statusFilter === 'in-stock'
              ? 'bg-green-600 text-white'
              : 'bg-cream-100 text-brown-700 hover:bg-cream-200'
          }`}
        >
          In Stock
        </a>
        <a
          href="/dashboard/inventory?status=low-stock"
          className={`px-4 py-2 rounded-lg font-body text-sm transition ${
            statusFilter === 'low-stock'
              ? 'bg-yellow-600 text-white'
              : 'bg-cream-100 text-brown-700 hover:bg-cream-200'
          }`}
        >
          Low Stock
        </a>
        <a
          href="/dashboard/inventory?status=out-of-stock"
          className={`px-4 py-2 rounded-lg font-body text-sm transition ${
            statusFilter === 'out-of-stock'
              ? 'bg-red-600 text-white'
              : 'bg-cream-100 text-brown-700 hover:bg-cream-200'
          }`}
        >
          Out of Stock
        </a>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-6">
          Error: {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-lg p-8 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
          <p className="mt-4 text-brown-600">Loading inventory...</p>
        </div>
      ) : (
        <>
          <InventoryTable items={items} onQuantityChange={() => {}} />

          {meta && (
            <div className="mt-6 flex justify-between items-center">
              <p className="text-sm text-brown-600">
                Showing {(page - 1) * meta.limit + 1} to{' '}
                {Math.min(page * meta.limit, meta.total)} of {meta.total} items
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-cream-300 rounded-lg disabled:opacity-50 hover:bg-cream-50 transition"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-brown-700">
                  Page {page} of {meta.pages}
                </span>
                <button
                  onClick={() => setPage(Math.min(meta.pages, page + 1))}
                  disabled={page === meta.pages}
                  className="px-4 py-2 border border-cream-300 rounded-lg disabled:opacity-50 hover:bg-cream-50 transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <InventoryContent />
    </Suspense>
  )
}
