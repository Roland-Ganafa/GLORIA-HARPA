'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import ProductCard from './ProductCard'

interface Product {
  id: string
  name: string
  slug: string
  price: number
  quantity: number
  images: Array<{ cloudinaryUrl: string; altText?: string }>
  category: { name: string; slug: string }
}

interface Category {
  id: string
  name: string
  slug: string
  description?: string
}

function ShopContent() {
  const searchParams = useSearchParams()
  const categoryFilter = searchParams?.get('category') || ''
  const [search, setSearch] = useState('')

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState<any>(null)
  const [priceRange, setPriceRange] = useState({ min: '', max: '' })
  const [sortBy, setSortBy] = useState('newest')

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [page, categoryFilter, priceRange, sortBy, search])

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/v1/categories?limit=50')
      const result = await response.json()
      setCategories(result.data)
    } catch (error) {
      console.error('Error fetching categories:', error)
    }
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        sortBy,
        ...(categoryFilter && { categoryId: categoryFilter }),
        ...(search && { search }),
        ...(priceRange.min && { priceMin: (parseInt(priceRange.min) * 100).toString() }),
        ...(priceRange.max && { priceMax: (parseInt(priceRange.max) * 100).toString() }),
      })

      const response = await fetch(`/api/v1/products?${params}`)
      const result = await response.json()
      setProducts(result.data)
      setMeta(result.meta)
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream-100">
      {/* Page Header */}
      <section className="bg-white section-padding">
        <div className="container-max">
          <h1 className="text-hero text-4xl mb-4">Shop Our Collection</h1>
          <p className="text-body text-xl text-brown-700">
            Discover our premium selection of handbags and fragrances
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="section-padding">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              {/* Search */}
              <div className="bg-white rounded-lg p-6 shadow-sm mb-6">
                <h3 className="font-display text-lg mb-4">Search</h3>
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                />
              </div>

              {/* Categories */}
              <div className="bg-white rounded-lg p-6 shadow-sm mb-6">
                <h3 className="font-display text-lg mb-4">Categories</h3>
                <div className="space-y-2">
                  <a
                    href="/shop"
                    className={`block px-4 py-2 rounded-lg text-sm transition ${
                      !categoryFilter
                        ? 'bg-gold-50 text-gold-600 font-semibold'
                        : 'hover:bg-cream-50 text-brown-700'
                    }`}
                  >
                    All Products
                  </a>
                  {categories.map((cat) => (
                    <a
                      key={cat.id}
                      href={`/shop?category=${cat.id}`}
                      className={`block px-4 py-2 rounded-lg text-sm transition ${
                        categoryFilter === cat.id
                          ? 'bg-gold-50 text-gold-600 font-semibold'
                          : 'hover:bg-cream-50 text-brown-700'
                      }`}
                    >
                      {cat.name}
                    </a>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="bg-white rounded-lg p-6 shadow-sm mb-6">
                <h3 className="font-display text-lg mb-4">Price Range</h3>
                <div className="space-y-3">
                  <input
                    type="number"
                    placeholder="Min (UGX)"
                    value={priceRange.min}
                    onChange={(e) => {
                      setPriceRange({ ...priceRange, min: e.target.value })
                      setPage(1)
                    }}
                    className="w-full px-4 py-2 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-gold-500"
                  />
                  <input
                    type="number"
                    placeholder="Max (UGX)"
                    value={priceRange.max}
                    onChange={(e) => {
                      setPriceRange({ ...priceRange, max: e.target.value })
                      setPage(1)
                    }}
                    className="w-full px-4 py-2 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-gold-500"
                  />
                </div>
              </div>

              {/* Sort */}
              <div className="bg-white rounded-lg p-6 shadow-sm">
                <h3 className="font-display text-lg mb-4">Sort</h3>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value)
                    setPage(1)
                  }}
                  className="w-full px-4 py-2 border border-cream-300 rounded-lg text-sm focus:outline-none focus:border-gold-500"
                >
                  <option value="newest">Newest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Products Grid */}
            <div className="lg:col-span-3">
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="bg-white rounded-lg overflow-hidden animate-pulse">
                      <div className="aspect-square bg-cream-200"></div>
                      <div className="p-6 space-y-3">
                        <div className="h-4 bg-cream-200 rounded w-3/4"></div>
                        <div className="h-4 bg-cream-200 rounded w-1/2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="bg-white rounded-lg p-12 text-center col-span-3">
                  <p className="text-brown-700 mb-4">No products found</p>
                  <p className="text-sm text-brown-600">Try adjusting your filters or search</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
                    {products.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>

                  {/* Pagination */}
                  {meta && meta.pages > 1 && (
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-brown-600">
                        Showing {(page - 1) * 12 + 1} to {Math.min(page * 12, meta.total)} of{' '}
                        {meta.total} products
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
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <ShopContent />
    </Suspense>
  )
}
