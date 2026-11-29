'use client'

import { useEffect, useState } from 'react'
import CategoriesManager from '@/components/dashboard/CategoriesManager'

interface Category {
  id: string
  name: string
  slug: string
  description?: string
  sortOrder: number
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [newCategory, setNewCategory] = useState({ name: '', description: '' })

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/merchant/categories')
      if (!response.ok) throw new Error('Failed to fetch categories')
      const result = await response.json()
      setCategories(result.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const response = await fetch('/api/merchant/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory),
      })
      if (!response.ok) throw new Error('Failed to create category')
      setNewCategory({ name: '', description: '' })
      setShowForm(false)
      await fetchCategories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-hero text-4xl mb-2">Categories</h1>
          <p className="text-brown-700">
            Organize your products into categories
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn-primary"
        >
          {showForm ? '✕ Cancel' : '+ Add Category'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-6">
          {error}
        </div>
      )}

      {/* Add Category Form */}
      {showForm && (
        <form
          onSubmit={handleAddCategory}
          className="bg-white rounded-lg p-6 shadow-sm mb-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Category Name
              </label>
              <input
                type="text"
                required
                value={newCategory.name}
                onChange={(e) =>
                  setNewCategory({ ...newCategory, name: e.target.value })
                }
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="e.g., Handbags"
              />
            </div>
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Description (Optional)
              </label>
              <input
                type="text"
                value={newCategory.description}
                onChange={(e) =>
                  setNewCategory({
                    ...newCategory,
                    description: e.target.value,
                  })
                }
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="Brief category description"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            Create Category
          </button>
        </form>
      )}

      {/* Categories List */}
      {loading ? (
        <div className="bg-white rounded-lg p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gold-500"></div>
          <p className="mt-4 text-brown-600">Loading categories...</p>
        </div>
      ) : (
        <CategoriesManager
          categories={categories}
          onCategoryDeleted={fetchCategories}
        />
      )}
    </div>
  )
}
