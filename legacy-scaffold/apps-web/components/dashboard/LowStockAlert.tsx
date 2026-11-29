import Link from 'next/link'

interface Product {
  id: string
  name: string
  quantity: number
}

interface LowStockAlertProps {
  products: Product[]
}

export default function LowStockAlert({ products }: LowStockAlertProps) {
  return (
    <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6">
      <div className="flex items-start gap-4">
        <span className="text-3xl">⚠️</span>
        <div className="flex-1">
          <h3 className="font-display text-lg text-yellow-900 mb-3">
            Low Stock Alert
          </h3>
          <p className="text-sm text-yellow-800 mb-4">
            {products.length} product{products.length !== 1 ? 's' : ''} running low on inventory.
          </p>
          <ul className="space-y-2">
            {products.map((product) => (
              <li key={product.id} className="flex justify-between items-center text-sm">
                <span className="text-brown-700">{product.name}</span>
                <span className="font-semibold text-yellow-700">
                  {product.quantity} left
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/dashboard/inventory?status=low-stock"
            className="inline-block mt-4 px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition text-sm"
          >
            Manage Inventory →
          </Link>
        </div>
      </div>
    </div>
  )
}
