'use client'

import { useState } from 'react'
import Link from 'next/link'
import ProductCard from './ProductCard'

interface ProductDetailProps {
  product: any
  related: any[]
}

export default function ProductDetail({ product, related }: ProductDetailProps) {
  const [selectedImage, setSelectedImage] = useState(product.images[0]?.cloudinaryUrl || '')
  const [quantity, setQuantity] = useState(1)

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-UG', {
      style: 'currency',
      currency: 'UGX',
      minimumFractionDigits: 0,
    }).format(price / 100)
  }

  const whatsappMessage = `Hi! I'm interested in: *${product.name}*

Price: ${formatPrice(product.price)}
Quantity: ${quantity}

Please confirm availability and arrange delivery.`

  return (
    <div className="min-h-screen bg-cream-100">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-cream-300 px-4 md:px-8 py-4">
        <div className="container-max">
          <div className="flex items-center gap-2 text-sm text-brown-600">
            <Link href="/" className="hover:text-gold-500">
              Home
            </Link>
            <span>/</span>
            <Link href="/shop" className="hover:text-gold-500">
              Shop
            </Link>
            <span>/</span>
            <span className="text-brown-900">{product.name}</span>
          </div>
        </div>
      </div>

      {/* Product Detail */}
      <section className="section-padding">
        <div className="container-max">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
            {/* Images */}
            <div>
              <div className="bg-white rounded-lg overflow-hidden mb-4 aspect-square">
                <img
                  src={selectedImage}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              {product.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {product.images.map((image: any, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(image.cloudinaryUrl)}
                      className={`rounded-lg overflow-hidden aspect-square border-2 transition ${
                        selectedImage === image.cloudinaryUrl
                          ? 'border-gold-500'
                          : 'border-cream-300'
                      }`}
                    >
                      <img
                        src={image.cloudinaryUrl}
                        alt={image.altText || `View ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div>
              <div className="mb-6">
                <p className="text-gold-500 text-sm font-semibold uppercase tracking-wide mb-2">
                  {product.category.name}
                </p>
                <h1 className="text-hero text-3xl md:text-4xl mb-4">{product.name}</h1>

                <div className="flex items-center gap-4 mb-6 pb-6 border-b border-cream-300">
                  <p className="font-display text-4xl text-gold-500">
                    {formatPrice(product.price)}
                  </p>
                  {product.quantity > 0 ? (
                    <span className="px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                      In Stock ({product.quantity} available)
                    </span>
                  ) : (
                    <span className="px-4 py-2 bg-red-100 text-red-700 rounded-full text-sm font-semibold">
                      Out of Stock
                    </span>
                  )}
                </div>

                {product.description && (
                  <p className="text-body mb-6 text-brown-800">{product.description}</p>
                )}

                {/* Attributes */}
                <div className="space-y-4 mb-8">
                  {product.color && (
                    <div>
                      <p className="text-sm font-semibold text-brown-900 mb-2">Color</p>
                      <p className="text-brown-700">{product.color}</p>
                    </div>
                  )}
                  {product.size && (
                    <div>
                      <p className="text-sm font-semibold text-brown-900 mb-2">Size</p>
                      <p className="text-brown-700">{product.size}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-brown-900 mb-2">SKU</p>
                    <p className="text-brown-700 font-mono text-sm">{product.sku}</p>
                  </div>
                </div>

                {/* Quantity & CTA */}
                {product.quantity > 0 && (
                  <div className="space-y-4 mb-8">
                    <div>
                      <label className="block text-sm font-semibold text-brown-900 mb-2">
                        Quantity
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="px-4 py-2 border border-cream-300 rounded-lg hover:bg-cream-100 transition"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          value={quantity}
                          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-20 px-4 py-2 border border-cream-300 rounded-lg text-center"
                          min="1"
                          max={product.quantity}
                        />
                        <button
                          onClick={() =>
                            setQuantity(Math.min(product.quantity, quantity + 1))
                          }
                          className="px-4 py-2 border border-cream-300 rounded-lg hover:bg-cream-100 transition"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-4 flex-col md:flex-row pt-4">
                      <a
                        href={`https://wa.me/256700000000?text=${encodeURIComponent(whatsappMessage)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 px-6 py-4 bg-gold-500 text-white rounded-lg hover:bg-gold-600 transition font-semibold text-center"
                      >
                        Message on WhatsApp
                      </a>
                      <button
                        onClick={() => {
                          const email = 'hello@gloriaharpa.ug'
                          const subject = encodeURIComponent(`Inquiry: ${product.name}`)
                          const body = encodeURIComponent(
                            `Hi,\n\nI'm interested in:\n${product.name}\n\nPrice: ${formatPrice(product.price)}\nQuantity: ${quantity}\n\nPlease provide more information.`
                          )
                          window.location.href = `mailto:${email}?subject=${subject}&body=${body}`
                        }}
                        className="flex-1 px-6 py-4 border-2 border-gold-500 text-gold-600 rounded-lg hover:bg-gold-50 transition font-semibold text-center"
                      >
                        Send Email
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-2 gap-4 pt-8 border-t border-cream-300">
                <div>
                  <p className="text-sm font-semibold text-brown-900">✓ Authentic</p>
                  <p className="text-xs text-brown-600">100% genuine</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-brown-900">✓ Fast Delivery</p>
                  <p className="text-xs text-brown-600">Across Uganda</p>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {related.length > 0 && (
            <div>
              <div className="text-center mb-12">
                <h2 className="text-section-title mb-4">You Might Also Like</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {related.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={{
                      ...prod,
                      images: prod.images || [],
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
