'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import ProductsTable from '@/components/dashboard/ProductsTable'

interface Product {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  published: boolean
  categoryId: string
}

interface PaginatedResponse {
  meta: {
    page: number
    limit: number
    total: number
    pages: number
  }
  data: Product[]
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState<any>(null)

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true)
        const response = await fetch(
          `/api/merchant/products?page=${page}&limit=20`
        )
        if (!response.ok) {
          throw new Error('Failed to fetch products')
        }
        const result: PaginatedResponse = await response.json()
        setProducts(result.data)
        setMeta(result.meta)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [page])

  return (
    <div className="p-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-hero text-4xl mb-2">Products</h1>
          <p className="text-brown-700">
            Manage your products and inventory
          </p>
        </div>
        <Link
          href="/dashboard/products/new"
          className="btn-primary"
        >
          + Add Product
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-6">
          Error: {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-lg p-8 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
          <p className="mt-4 text-brown-600">Loading products...</p>
        </div>
      ) : (
        <>
          <ProductsTable products={products} />

          {meta && (
            <div className="mt-6 flex justify-between items-center">
              <p className="text-sm text-brown-600">
                Showing {(page - 1) * meta.limit + 1} to{' '}
                {Math.min(page * meta.limit, meta.total)} of {meta.total} products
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
