'use client'

import { useRouter } from 'next/navigation'

export default function NewProductPage() {
  const router = useRouter()

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-hero text-4xl mb-2">Add New Product</h1>
        <p className="text-brown-700">
          Create a new product for your store
        </p>
      </div>

      <div className="max-w-2xl bg-white rounded-lg shadow-sm p-8">
        <form className="space-y-6">
          <div>
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Product Name *
            </label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
              placeholder="e.g., Classic Leather Handbag"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Category *
              </label>
              <select className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500">
                <option>Select category</option>
              </select>
            </div>
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                SKU *
              </label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="GH-001"
              />
            </div>
          </div>

          <div>
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Description
            </label>
            <textarea
              rows={4}
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
              placeholder="Describe your product..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Price (UGX) *
              </label>
              <input
                type="number"
                required
                min="0"
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="85000"
              />
            </div>
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Quantity *
              </label>
              <input
                type="number"
                required
                min="0"
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="10"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Color
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="e.g., Brown"
              />
            </div>
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Size
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="e.g., Medium"
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Product Images
            </label>
            <p className="text-xs text-brown-600 mb-2">
              Upload images from Cloudinary or paste URLs (comma-separated)
            </p>
            <textarea
              rows={3}
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
              placeholder="https://res.cloudinary.com/..."
            />
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="w-4 h-4" defaultChecked />
              <span className="font-body text-sm text-brown-900">
                Published (visible to customers)
              </span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="w-4 h-4" defaultChecked />
              <span className="font-body text-sm text-brown-900">
                Available on Plug (discoverable through Plug platform)
              </span>
            </label>
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-gold-500 text-white rounded-lg hover:bg-gold-600 transition font-semibold"
            >
              Create Product
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 px-6 py-3 border border-cream-300 text-brown-700 rounded-lg hover:bg-cream-50 transition font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>

        <p className="text-xs text-brown-600 mt-8 pt-8 border-t border-cream-300">
          💡 Tip: Add high-quality images and detailed descriptions to help customers
          make purchase decisions. Update product information anytime from the Products list.
        </p>
      </div>
    </div>
  )
}
