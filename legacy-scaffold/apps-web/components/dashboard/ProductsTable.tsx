'use client'

import Link from 'next/link'
import { useState } from 'react'

interface Product {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  published: boolean
  categoryId: string
}

interface ProductsTableProps {
  products: Product[]
}

export default function ProductsTable({ products }: ProductsTableProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-UG', {
      style: 'currency',
      currency: 'UGX',
      minimumFractionDigits: 0,
    }).format(price / 100)
  }

  const getInventoryColor = (quantity: number) => {
    if (quantity === 0) return 'text-red-600 bg-red-50'
    if (quantity <= 2) return 'text-yellow-600 bg-yellow-50'
    return 'text-green-600 bg-green-50'
  }

  const getInventoryLabel = (quantity: number) => {
    if (quantity === 0) return 'Out of Stock'
    if (quantity <= 2) return 'Low Stock'
    return 'In Stock'
  }

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-lg p-12 text-center">
        <p className="text-brown-600 mb-4">No products yet</p>
        <Link href="/dashboard/products/new" className="text-gold-500 hover:underline">
          Create your first product
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-cream-50 border-b border-cream-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-semibold text-brown-700 uppercase">
                Product
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-brown-700 uppercase">
                SKU
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-brown-700 uppercase">
                Price
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-brown-700 uppercase">
                Quantity
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-brown-700 uppercase">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-semibold text-brown-700 uppercase">
                Published
              </th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-brown-700 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {products.map((product) => (
              <tr
                key={product.id}
                onMouseEnter={() => setHoveredId(product.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="hover:bg-cream-50 transition"
              >
                <td className="px-6 py-4">
                  <p className="font-body text-brown-900 font-medium">
                    {product.name}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm text-brown-600 font-mono">{product.sku}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-brown-900 font-semibold">
                    {formatPrice(product.price)}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-brown-900 font-semibold">{product.quantity}</p>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getInventoryColor(
                      product.quantity
                    )}`}
                  >
                    {getInventoryLabel(product.quantity)}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      product.published
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {product.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  {hoveredId === product.id && (
                    <div className="flex justify-end gap-3">
                      <Link
                        href={`/dashboard/products/${product.id}`}
                        className="text-gold-500 hover:text-gold-600 text-sm font-semibold"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              'Are you sure you want to delete this product?'
                            )
                          ) {
                            // TODO: Implement delete
                          }
                        }}
                        className="text-red-500 hover:text-red-600 text-sm font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
