// Merchant types
export interface Merchant {
  id: string
  name: string
  slug: string
  description?: string
  logo?: string
  phone?: string
  whatsapp?: string
  email: string
  location?: string
  website?: string
  lowStockThreshold: number
  createdAt: Date
  updatedAt: Date
}

// User types
export interface User {
  id: string
  merchantId: string
  email: string
  name: string
  role: 'admin' | 'staff'
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// Category types
export interface Category {
  id: string
  merchantId: string
  name: string
  slug: string
  description?: string
  image?: string
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}

// Product types
export interface Product {
  id: string
  merchantId: string
  categoryId: string
  name: string
  slug: string
  description?: string
  price: number // in cents
  quantity: number
  sku: string
  color?: string
  size?: string
  published: boolean
  availableOnPlug: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ProductImage {
  id: string
  productId: string
  cloudinaryUrl: string
  altText?: string
  sortOrder: number
  createdAt: Date
}

export interface ProductWithImages extends Product {
  images: ProductImage[]
}

// Order/Enquiry types
export interface Order {
  id: string
  merchantId: string
  productId?: string
  customerName: string
  customerEmail: string
  customerPhone: string
  quantity: number
  totalPrice?: number
  status: 'enquiry' | 'pending' | 'completed' | 'cancelled'
  notes?: string
  createdAt: Date
  updatedAt: Date
}

// Plug Integration types
export interface PlugIntegration {
  id: string
  merchantId: string
  status: 'connected' | 'disconnected'
  apiKeyHash: string
  lastSyncAt?: Date
  productsVisibleCount: number
  categoriesVisibleCount: number
  createdAt: Date
  updatedAt: Date
}

// API Response types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  meta: {
    page: number
    limit: number
    total: number
    pages: number
  }
  data: T[]
}

// Auth types
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user: User
  token: string
  refreshToken: string
}

// Product Inventory Status
export type InventoryStatus = 'in-stock' | 'low-stock' | 'out-of-stock' | 'unavailable'

export function getInventoryStatus(
  quantity: number,
  lowStockThreshold: number = 2
): InventoryStatus {
  if (quantity === 0) return 'out-of-stock'
  if (quantity <= lowStockThreshold) return 'low-stock'
  return 'in-stock'
}
