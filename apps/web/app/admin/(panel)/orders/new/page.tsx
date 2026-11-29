import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { PageHeader } from '@/components/admin/ui'
import { LogOrderForm } from '@/components/admin/LogOrderForm'
import { logWhatsAppOrderAction } from '../../../actions'

export const metadata = { title: 'Log a WhatsApp order' }

export default async function NewOrderPage() {
  await requireAdminPage('orders.create')
  const [zones, variants] = await Promise.all([
    db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.productVariant.findMany({
      where: { isActive: true, priceUgx: { not: null }, kind: { not: 'GIFT_BOX' }, product: { status: 'LIVE' } },
      include: { product: { select: { name: true, sortOrder: true } } },
      orderBy: [{ product: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
    }),
  ])
  return (
    <>
      <Link href="/admin/orders" className="inline-flex h-11 items-center text-sm font-semibold underline">All orders</Link>
      <PageHeader
        title="Log a WhatsApp order"
        description="Record chat and phone orders here so stock and sales stay accurate across web and WhatsApp. Gift boxes are ordered through the website builder."
      />
      <LogOrderForm
        action={logWhatsAppOrderAction}
        zones={zones.map((z) => ({ id: z.id, name: z.name, feeUgx: z.feeUgx }))}
        variants={variants.map((v) => ({ id: v.id, name: `${v.product.name} · ${v.label}`, priceUgx: v.priceUgx!, stockQty: v.stockQty }))}
      />
    </>
  )
}
