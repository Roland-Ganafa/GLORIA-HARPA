'use client'

import { useEffect, useState } from 'react'

interface PlugIntegration {
  id: string
  status: 'connected' | 'disconnected'
  productsVisibleCount: number
  categoriesVisibleCount: number
  lastSyncAt?: string
}

export default function PlugIntegrationPage() {
  const [integration, setIntegration] = useState<PlugIntegration | null>(null)
  const [loading, setLoading] = useState(true)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    fetchIntegration()
  }, [])

  const fetchIntegration = async () => {
    try {
      // TODO: Create GET endpoint for plug integration status
      setLoading(false)
    } catch (error) {
      console.error('Error fetching integration:', error)
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-hero text-4xl mb-2">Plug Integration</h1>
        <p className="text-brown-700">
          Make your products discoverable on Plug
        </p>
      </div>

      <div className="max-w-2xl">
        {/* Integration Status Card */}
        <div className="bg-white rounded-lg p-8 shadow-sm mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl mb-2">Connect to Plug</h2>
              <p className="text-brown-700">
                Plug is a commerce discovery platform that connects customers to merchants.
              </p>
            </div>
            <div className={`text-4xl ${connected ? '✅' : '⚪'}`}></div>
          </div>

          {connected ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
              <p className="text-green-800 font-semibold mb-2">
                ✓ Connected to Plug
              </p>
              <p className="text-green-700 text-sm mb-4">
                Your products are discoverable on Plug. Customers searching for your
                products will find you.
              </p>
              <dl className="grid grid-cols-2 gap-4 text-sm mb-4">
                <div>
                  <dt className="text-green-700 font-semibold">Products Visible</dt>
                  <dd className="text-2xl font-display text-green-900">18</dd>
                </div>
                <div>
                  <dt className="text-green-700 font-semibold">Categories</dt>
                  <dd className="text-2xl font-display text-green-900">9</dd>
                </div>
              </dl>
              <button
                onClick={() => setConnected(false)}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition text-sm"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div className="bg-cream-100 border-2 border-dashed border-gold-300 rounded-lg p-6 mb-6">
              <p className="text-brown-700 mb-4">
                Connecting to Plug is free and takes just a few minutes. Your products will
                be instantly discoverable to customers searching on Plug.
              </p>
              <button
                onClick={() => setConnected(true)}
                className="px-6 py-3 bg-gold-500 text-white rounded-lg hover:bg-gold-600 transition font-semibold"
              >
                Connect to Plug
              </button>
            </div>
          )}
        </div>

        {/* Features */}
        <div className="bg-white rounded-lg p-8 shadow-sm">
          <h3 className="font-display text-xl mb-4">How Plug Works</h3>
          <ul className="space-y-4">
            <li className="flex gap-4">
              <span className="text-2xl">🔍</span>
              <div>
                <p className="font-semibold text-brown-900">Discovery</p>
                <p className="text-sm text-brown-600">
                  Customers search for products and merchants on Plug
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="text-2xl">📱</span>
              <div>
                <p className="font-semibold text-brown-900">Matching</p>
                <p className="text-sm text-brown-600">
                  Plug matches customers with relevant merchants
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="text-2xl">💬</span>
              <div>
                <p className="font-semibold text-brown-900">Connection</p>
                <p className="text-sm text-brown-600">
                  Customers visit your store and inquire about products
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* API Information */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-display text-lg text-blue-900 mb-3">For Developers</h3>
          <p className="text-sm text-blue-800 mb-4">
            Plug uses a public REST API to access your product catalogue. No sensitive data
            is exposed. <a href="/docs/api" className="underline font-semibold">View API documentation</a>
          </p>
        </div>
      </div>
    </div>
  )
}
