'use client'

import { useState } from 'react'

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

interface InventoryTableProps {
  items: InventoryItem[]
  onQuantityChange?: (id: string, quantity: number) => void
}

export default function InventoryTable({
  items,
  onQuantityChange,
}: InventoryTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState<number>(0)

  const handleEdit = (item: InventoryItem) => {
    setEditingId(item.id)
    setEditValue(item.quantity)
  }

  const handleSave = async (id: string) => {
    try {
      const response = await fetch(`/api/merchant/products/${id}/quantity`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: editValue }),
      })
      if (response.ok) {
        setEditingId(null)
        onQuantityChange?.(id, editValue)
        // Refresh page or update state
        window.location.reload()
      }
    } catch (error) {
      console.error('Error updating quantity:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in-stock':
        return 'bg-green-100 text-green-700'
      case 'low-stock':
        return 'bg-yellow-100 text-yellow-700'
      case 'out-of-stock':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-UG', {
      style: 'currency',
      currency: 'UGX',
      minimumFractionDigits: 0,
    }).format(price / 100)
  }

  if (items.length === 0) {
    return (
      <div className="bg-white rounded-lg p-12 text-center">
        <p className="text-brown-600">No items found in this category</p>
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
                Category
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
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-cream-50 transition">
                <td className="px-6 py-4">
                  <p className="font-body text-brown-900 font-medium">
                    {item.name}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm text-brown-600 font-mono">{item.sku}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-sm text-brown-700">{item.category.name}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-brown-900 font-semibold">
                    {formatPrice(item.price)}
                  </p>
                </td>
                <td className="px-6 py-4">
                  {editingId === item.id ? (
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={editValue}
                        onChange={(e) =>
                          setEditValue(parseInt(e.target.value) || 0)
                        }
                        className="w-20 px-2 py-1 border border-cream-300 rounded"
                      />
                      <button
                        onClick={() => handleSave(item.id)}
                        className="px-3 py-1 bg-gold-500 text-white rounded text-sm hover:bg-gold-600"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 border border-cream-300 text-brown-700 rounded text-sm hover:bg-cream-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <p className="text-brown-900 font-semibold">
                        {item.quantity}
                      </p>
                      <button
                        onClick={() => handleEdit(item)}
                        className="text-xs text-gold-500 hover:text-gold-600"
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                      item.status
                    )}`}
                  >
                    {item.status
                      .split('-')
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
