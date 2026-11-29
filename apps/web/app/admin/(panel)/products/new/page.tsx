import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { PageHeader } from '@/components/admin/ui'
import { ProductForm } from '@/components/admin/ProductForm'
import { createProductAction } from '../../../actions'

export const metadata = { title: 'Add product' }

export default async function NewProductPage() {
  await requireAdminPage('products.manage')
  const collections = await db.collection.findMany({ orderBy: { sortOrder: 'asc' } })
  return (
    <>
      <Link href="/admin/products" className="inline-flex h-11 items-center text-sm font-semibold underline">All products</Link>
      <PageHeader title="Add product" description="Save it as a draft first. You'll add sizes, prices, costs and photos on the next screen." />
      <ProductForm action={createProductAction} collections={collections} />
    </>
  )
}
