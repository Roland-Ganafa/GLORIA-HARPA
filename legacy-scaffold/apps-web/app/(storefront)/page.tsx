import { Metadata } from 'next'
import Hero from '@/components/storefront/Hero'
import FeaturedCollections from '@/components/storefront/FeaturedCollections'
import FeaturedProducts from '@/components/storefront/FeaturedProducts'
import BrandStory from '@/components/storefront/BrandStory'
import CallToAction from '@/components/storefront/CallToAction'

export const metadata: Metadata = {
  title: 'Home',
  description: 'Elegance, Made Personal. Discover premium handbags and oil perfumes from GLORIA HARPA.',
  openGraph: {
    title: 'GLORIA HARPA | Premium Handbags & Oil Perfumes',
    description: 'Elegance, Made Personal. Discover premium handbags and oil perfumes from Kampala, Uganda.',
    type: 'website',
  },
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedCollections />
      <FeaturedProducts />
      <BrandStory />
      <CallToAction />
    </>
  )
}
