'use client'

import { useEffect, useState } from 'react'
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

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('/api/v1/products?limit=6')
        const result = await response.json()
        setProducts(result.data)
      } catch (error) {
        console.error('Error fetching products:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  return (
    <section className="section-padding bg-cream-50">
      <div className="container-max">
        <div className="text-center mb-16">
          <div className="accent-line mx-auto mb-4"></div>
          <h2 className="text-section-title mb-4">Featured Products</h2>
          <p className="text-body max-w-2xl mx-auto">
            Discover our most popular items
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-lg overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-cream-200"></div>
                <div className="p-6 space-y-3">
                  <div className="h-4 bg-cream-200 rounded w-3/4"></div>
                  <div className="h-4 bg-cream-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="text-center mt-12">
          <a href="/shop" className="btn-secondary">
            View All Products →
          </a>
        </div>
      </div>
    </section>
  )
}
