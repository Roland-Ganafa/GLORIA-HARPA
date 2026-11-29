'use client'

import { useEffect, useState } from 'react'

interface MerchantProfile {
  id: string
  name: string
  description?: string
  phone?: string
  whatsapp?: string
  email: string
  location?: string
  website?: string
  lowStockThreshold: number
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<MerchantProfile | null>(null)
  const [formData, setFormData] = useState<Partial<MerchantProfile>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const response = await fetch('/api/merchant/profile')
      if (!response.ok) throw new Error('Failed to fetch profile')
      const result = await response.json()
      setProfile(result.data)
      setFormData(result.data)
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Error fetching profile',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      const response = await fetch('/api/merchant/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) throw new Error('Failed to update profile')

      const result = await response.json()
      setProfile(result.data)
      setMessage({ type: 'success', text: 'Profile updated successfully!' })
      setTimeout(() => setMessage(null), 3000)
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Error updating profile',
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-10 w-48 bg-cream-200 rounded"></div>
          <div className="space-y-3">
            <div className="h-12 w-full bg-cream-200 rounded"></div>
            <div className="h-12 w-full bg-cream-200 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-hero text-4xl mb-2">Business Profile</h1>
        <p className="text-brown-700">
          Manage your business information and settings
        </p>
      </div>

      {message && (
        <div
          className={`rounded-lg p-4 mb-6 ${
            message.type === 'success'
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-8 space-y-6">
          {/* Business Name */}
          <div>
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Business Name
            </label>
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Business Description
            </label>
            <textarea
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
              placeholder="Tell customers about your business..."
            />
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="+256 700 000 000"
              />
            </div>
          </div>

          {/* WhatsApp & Location */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                WhatsApp Number
              </label>
              <input
                type="tel"
                value={formData.whatsapp || ''}
                onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="+256 700 000 000"
              />
            </div>
            <div>
              <label className="block font-body text-sm font-medium text-brown-900 mb-2">
                Business Location
              </label>
              <input
                type="text"
                value={formData.location || ''}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
                placeholder="Kampala, Uganda"
              />
            </div>
          </div>

          {/* Website */}
          <div>
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Website URL
            </label>
            <input
              type="url"
              value={formData.website || ''}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
              placeholder="https://example.com"
            />
          </div>

          {/* Low Stock Threshold */}
          <div>
            <label className="block font-body text-sm font-medium text-brown-900 mb-2">
              Low Stock Threshold
            </label>
            <input
              type="number"
              value={formData.lowStockThreshold || 2}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  lowStockThreshold: parseInt(e.target.value),
                })
              }
              min="0"
              className="w-full px-4 py-2 border border-cream-300 rounded-lg focus:outline-none focus:border-gold-500"
            />
            <p className="text-xs text-brown-600 mt-1">
              Products with quantity at or below this number will be marked as low stock
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-gold-500 text-white rounded-lg hover:bg-gold-600 disabled:opacity-50 transition font-semibold"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
