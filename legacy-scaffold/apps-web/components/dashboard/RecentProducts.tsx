import Link from 'next/link'

interface Product {
  id: string
  name: string
  createdAt: string
  published: boolean
}

interface RecentProductsProps {
  products: Product[]
}

export default function RecentProducts({ products }: RecentProductsProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="p-6 border-b border-cream-200">
        <h3 className="font-display text-lg">Recent Products</h3>
        <p className="text-sm text-brown-600 mt-1">
          Last 5 products added to your catalogue
        </p>
      </div>
      <div className="divide-y divide-cream-200">
        {products.length === 0 ? (
          <div className="p-6 text-center text-brown-600">
            No products yet. <Link href="/dashboard/products/new" className="text-gold-500 hover:underline">Add your first product</Link>
          </div>
        ) : (
          products.map((product) => (
            <div key={product.id} className="p-4 flex justify-between items-center hover:bg-cream-50 transition">
              <div>
                <p className="font-body text-brown-900">{product.name}</p>
                <p className="text-xs text-brown-600 mt-1">
                  {formatDate(product.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs font-semibold px-2 py-1 rounded ${
                  product.published
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {product.published ? 'Published' : 'Draft'}
                </span>
                <Link
                  href={`/dashboard/products/${product.id}`}
                  className="text-gold-500 hover:text-gold-600 text-sm"
                >
                  Edit →
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="p-4 bg-cream-50 text-center">
        <Link
          href="/dashboard/products"
          className="text-gold-500 hover:text-gold-600 text-sm font-semibold"
        >
          View All Products →
        </Link>
      </div>
    </div>
  )
}
