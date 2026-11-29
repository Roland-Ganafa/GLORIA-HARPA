import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getReseller } from '@/lib/auth/guard'
import { BulkOrderForm } from '@/components/store/BulkOrderForm'
import { Eyebrow } from '@/components/ui/primitives'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Wholesale', robots: { index: false } }

export default async function WholesalePage() {
  const reseller = await getReseller()
  if (!reseller) redirect('/resellers')
  const variants = await db.productVariant.findMany({
    where: { isActive: true, product: { status: { not: 'DRAFT' } } },
    include: { product: { select: { name: true, sortOrder: true, status: true } } },
    orderBy: [{ product: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
  })
  return (
    <div className="container-shop max-w-3xl pt-6">
      <Eyebrow>Wholesale</Eyebrow>
      <h1 className="mt-1 text-[40px]">Hi, {reseller.name.split(' ')[0]}</h1>
      <p className="mt-1 text-[15px] text-muted">Your wholesale prices. Send a bulk order and we&apos;ll confirm stock, totals and delivery with you.</p>
      <BulkOrderForm
        rows={variants.map((v) => ({
          variantId: v.id,
          name: v.product.name,
          label: v.label,
          wholesalePriceUgx: v.wholesalePriceUgx,
          comingSoon: v.product.status === 'COMING_SOON',
        }))}
      />
    </div>
  )
}
