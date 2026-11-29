import { Metadata } from 'next'
import ShopPage from '@/components/storefront/ShopPage'

export const metadata: Metadata = {
  title: 'Shop',
  description: 'Browse our collection of premium handbags and oil perfumes. Free delivery on orders over UGX 100,000.',
  openGraph: {
    title: 'Shop | GLORIA HARPA',
    description: 'Browse premium ladies handbags and oil perfumes with fast delivery across Uganda.',
  },
}

export default function Shop() {
  return <ShopPage />
}
