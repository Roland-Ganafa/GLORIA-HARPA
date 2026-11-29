import Link from 'next/link'
import Image from 'next/image'

interface Product {
  name: string
  slug: string
  price: number
  quantity: number
  images: Array<{ cloudinaryUrl: string; altText?: string }>
  category: { name: string; slug: string }
}

interface ProductCardProps {
  product: Product
}

export default function ProductCard({ product }: ProductCardProps) {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-UG', {
      style: 'currency',
      currency: 'UGX',
      minimumFractionDigits: 0,
    }).format(price / 100)
  }

  const primaryImage = product.images[0]?.cloudinaryUrl

  return (
    <Link href={`/products/${product.slug}`} className="group">
      <div className="card overflow-hidden h-full flex flex-col hover-lift">
        {/* Image */}
        <div className="card-image aspect-square bg-cream-200 relative overflow-hidden">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.images[0]?.altText || product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gold-100 to-cream-100 text-4xl">
              👜
            </div>
          )}

          {/* Availability Badge */}
          <div className="absolute top-4 right-4">
            {product.quantity > 0 ? (
              <span className="inline-block px-3 py-1 bg-green-500 text-white rounded-full text-xs font-semibold">
                In Stock
              </span>
            ) : (
              <span className="inline-block px-3 py-1 bg-red-500 text-white rounded-full text-xs font-semibold">
                Out of Stock
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 flex flex-col">
          <p className="text-xs text-gold-500 font-semibold uppercase tracking-wide mb-2">
            {product.category.name}
          </p>
          <h3 className="text-card-title text-brown-900 mb-3 group-hover:text-gold-500 transition">
            {product.name}
          </h3>
          <div className="mt-auto flex items-center justify-between">
            <p className="font-display text-xl font-semibold text-gold-500">
              {formatPrice(product.price)}
            </p>
            <span className="text-gold-500 group-hover:translate-x-1 transition-transform">
              →
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
