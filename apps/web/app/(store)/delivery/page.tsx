import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { ugx } from '@/lib/format'
import { getWhatsAppNumber } from '@/lib/settings'
import { waLink, waMessages } from '@/lib/whatsapp'
import { RichText } from '@/components/store/RichText'
import { ButtonLink } from '@/components/ui/primitives'
import { IconWhatsApp } from '@/components/ui/icons'

export const revalidate = 300
export const metadata: Metadata = { title: 'Delivery zones and fees' }

export default async function DeliveryPage() {
  const [zones, page, wa] = await Promise.all([
    db.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.contentPage.findUnique({ where: { slug: 'delivery' } }),
    getWhatsAppNumber(),
  ])
  const anyProvisional = zones.some((z) => z.feeUgx !== null && !z.feeConfirmed)
  return (
    <article className="container-shop max-w-2xl pt-6">
      <h1 className="text-[40px]">{page?.title ?? 'Delivery zones and fees'}</h1>
      <div className="mt-5 overflow-hidden rounded-card border border-line">
        <table className="w-full text-left text-[15px]">
          <caption className="sr-only">Delivery zones, timing and fees</caption>
          <thead className="bg-softblush">
            <tr>
              <th scope="col" className="px-4 py-3">Zone</th>
              <th scope="col" className="px-4 py-3">Timing</th>
              <th scope="col" className="px-4 py-3 text-right">Fee</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-paper">
            {zones.map((z) => (
              <tr key={z.id}>
                <th scope="row" className="px-4 py-3 font-semibold">
                  {z.name}
                  {z.allowsCashOnDelivery && <span className="block text-sm font-normal text-muted">Cash on delivery available</span>}
                </th>
                <td className="px-4 py-3 text-muted">{z.etaText ?? z.description}</td>
                <td className="px-4 py-3 text-right font-semibold">{z.feeUgx === null ? 'Courier quote' : ugx(z.feeUgx)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {anyProvisional && (
        <p className="mt-3 text-sm text-muted">We&apos;re finalising fees with our couriers, so these may change. Your fee is always shown before you pay.</p>
      )}
      {page && (
        <div className="mt-6">
          <RichText body={page.body} />
        </div>
      )}
      <ButtonLink href={waLink(wa, waMessages.delivery())} external variant="secondary">
        <IconWhatsApp size={20} /> Ask about delivery
      </ButtonLink>
    </article>
  )
}
