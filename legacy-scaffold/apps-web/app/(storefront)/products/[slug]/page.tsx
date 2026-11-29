import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProductDetail from '@/components/storefront/ProductDetail'

interface Props {
  params: { slug: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const response = await fetch(
      `${process.env.NEXTAUTH_URL}/api/v1/products/${params.slug}`,
      { cache: 'revalidate' }
    )

    if (!response.ok) {
      return {
        title: 'Product Not Found',
      }
    }

    const { data } = await response.json()
    const product = data.product

    return {
      title: product.name,
      description: product.description || `Premium ${product.name} from GLORIA HARPA`,
      openGraph: {
        title: product.name,
        description: product.description,
        images: product.images[0]
          ? [{ url: product.images[0].cloudinaryUrl }]
          : [],
      },
    }
  } catch (error) {
    return {
      title: 'Product',
    }
  }
}

export default async function ProductPage({ params }: Props) {
  try {
    const response = await fetch(
      `${process.env.NEXTAUTH_URL}/api/v1/products/${params.slug}`,
      { cache: 'revalidate' }
    )

    if (!response.ok) {
      notFound()
    }

    const result = await response.json()

    return <ProductDetail product={result.data.product} related={result.data.related} />
  } catch (error) {
    notFound()
  }
}
