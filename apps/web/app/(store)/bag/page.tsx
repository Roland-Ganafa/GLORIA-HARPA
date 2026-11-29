import type { Metadata } from 'next'
import { BagView } from '@/components/store/BagView'

export const metadata: Metadata = { title: 'Your bag', robots: { index: false } }

export default function BagPage() {
  return (
    <div className="container-shop pt-6">
      <h1 className="mb-4 text-[40px]">Your bag</h1>
      <BagView />
    </div>
  )
}
