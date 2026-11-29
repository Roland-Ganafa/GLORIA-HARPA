'use client'

import { useState } from 'react'

interface Category {
  id: string
  name: string
  slug: string
  description?: string
  sortOrder: number
}

interface CategoriesManagerProps {
  categories: Category[]
  onCategoryDeleted?: () => void
}

export default function CategoriesManager({
  categories,
  onCategoryDeleted,
}: CategoriesManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Partial<Category>>({})

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete category "${name}"? Products cannot be deleted if they belong to this category.`)) {
      return
    }

    try {
      const response = await fetch(`/api/merchant/categories/${id}`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete category')
      }
      onCategoryDeleted?.()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error deleting category')
    }
  }

  const handleEdit = (category: Category) => {
    setEditingId(category.id)
    setEditValues(category)
  }

  const handleSave = async (id: string) => {
    try {
      const response = await fetch(`/api/merchant/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editValues.name,
          description: editValues.description,
        }),
      })
      if (!response.ok) throw new Error('Failed to update category')
      setEditingId(null)
      onCategoryDeleted?.()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error updating category')
    }
  }

  if (categories.length === 0) {
    return (
      <div className="bg-white rounded-lg p-12 text-center">
        <p className="text-brown-600">No categories created yet</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {categories.map((category) => (
        <div
          key={category.id}
          className="bg-white rounded-lg p-6 shadow-sm border border-cream-200 hover:shadow-md transition"
        >
          {editingId === category.id ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSave(category.id)
              }}
              className="space-y-4"
            >
              <input
                type="text"
                value={editValues.name || ''}
                onChange={(e) =>
                  setEditValues({ ...editValues, name: e.target.value })
                }
                className="w-full px-3 py-2 border border-cream-300 rounded-lg text-sm"
              />
              <textarea
                value={editValues.description || ''}
                onChange={(e) =>
                  setEditValues({ ...editValues, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-cream-300 rounded-lg text-sm"
                rows={2}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 px-3 py-2 bg-gold-500 text-white rounded-lg text-sm hover:bg-gold-600"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="flex-1 px-3 py-2 border border-cream-300 text-brown-700 rounded-lg text-sm hover:bg-cream-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <h3 className="font-display text-lg text-brown-900 mb-2">
                {category.name}
              </h3>
              {category.description && (
                <p className="text-sm text-brown-600 mb-4">
                  {category.description}
                </p>
              )}
              <p className="text-xs text-brown-500 mb-4 font-mono">
                Slug: {category.slug}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(category)}
                  className="flex-1 px-3 py-2 text-sm text-gold-500 hover:bg-gold-50 rounded-lg transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(category.id, category.name)}
                  className="flex-1 px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg transition"
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}
