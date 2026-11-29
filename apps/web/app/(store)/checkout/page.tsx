import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { getWhatsAppNumber } from '@/lib/settings'
import { getPaymentProvider } from '@/lib/payments/providers'
import { isOnlineMethod } from '@/lib/payments/types'
import { CheckoutForm } from '@/components/store/CheckoutForm'

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function CheckoutPage() {
  const [zones, methods, wa] = await Promise.all([
    db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.paymentMethodConfig.findMany({ where: { enabled: true }, orderBy: { sortOrder: 'asc' } }),
    getWhatsAppNumber(),
  ])
  const provider = getPaymentProvider()
  return (
    <div className="container-shop pt-6">
      <h1 className="text-[40px]">Checkout</h1>
      <p className="mt-1 text-[15px] text-muted">One page, no account. Delivery fee shown before you pay.</p>
      <CheckoutForm
        whatsappNumber={wa}
        testMode={provider.isSandbox}
        zones={zones.map((z) => ({
          id: z.id,
          name: z.name,
          description: z.description,
          feeUgx: z.feeUgx,
          allowsCashOnDelivery: z.allowsCashOnDelivery,
        }))}
        methods={methods.map((m) => ({
          method: m.method,
          label: m.label,
          description: m.description,
          available: isOnlineMethod(m.method) ? provider.supports(m.method) : true,
        }))}
      />
    </div>
  )
}
