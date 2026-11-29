import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import type { OrderStatus } from '@prisma/client'
import { db } from '@/lib/db'
import { dateTime, ugx } from '@/lib/format'
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/labels'
import { ORDER_STEPS } from '@/lib/orders/status'
import { getWhatsAppNumber } from '@/lib/settings'
import { getPaymentProvider } from '@/lib/payments/providers'
import { isOnlineMethod } from '@/lib/payments/types'
import { waLink, waMessages } from '@/lib/whatsapp'
import { Alert, Badge, ButtonLink } from '@/components/ui/primitives'
import { IconCall, IconCheck, IconWhatsApp } from '@/components/ui/icons'
import { PaymentPanel } from '@/components/store/PaymentPanel'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Track your order', robots: { index: false, follow: false } }

const headline: Record<OrderStatus, string> = {
  PENDING: "We've got your order",
  CONFIRMED: 'Your order is confirmed',
  PACKED: 'Packed and sealed',
  ON_THE_WAY: 'Your scent is on the way',
  DELIVERED: 'Delivered. Enjoy!',
  CANCELLED: 'This order was cancelled',
}

export default async function TrackPage({ params, searchParams }: { params: { token: string }; searchParams: { new?: string } }) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(params.token)) notFound()
  const order = await db.order.findUnique({
    where: { trackingToken: params.token },
    include: {
      items: true,
      statusEvents: { orderBy: { createdAt: 'asc' } },
      deliveryZone: { select: { etaText: true } },
    },
  })
  if (!order) notFound()
  const wa = await getWhatsAppNumber()
  const provider = getPaymentProvider()

  const reached = (s: OrderStatus) => order.statusEvents.find((e) => e.status === s)
  const currentIdx = ORDER_STEPS.indexOf(order.status)
  const needsPayment =
    isOnlineMethod(order.paymentMethod) &&
    order.status !== 'CANCELLED' &&
    order.paymentStatus !== 'PAID' &&
    order.paymentStatus !== 'REFUNDED'

  return (
    <div className="container-shop pt-6">
      <div className="mx-auto max-w-lg">
        {searchParams.new && (
          <Alert tone="success" title="Thank you! Your order is in." className="mb-4">
            Save this page — it&apos;s your tracking link. No login needed.
          </Alert>
        )}

        <section className="rounded-card bg-blush p-6" aria-labelledby="order-title">
          <Badge>Order {order.reference}</Badge>
          <h1 id="order-title" className="mt-3 text-[34px]">{headline[order.status]}</h1>
          <p className="mt-2 text-[15px]">
            Delivering to {order.deliveryArea}, {order.deliveryZoneName} · {paymentMethodLabel[order.paymentMethod]} ·{' '}
            <strong>{paymentStatusLabel[order.paymentStatus]}</strong>
          </p>
          {order.deliveryZone?.etaText && order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
            <p className="mt-1 text-sm">Estimated delivery: {order.deliveryZone.etaText}</p>
          )}
        </section>

        {order.deliveryFeePending && order.status !== 'CANCELLED' && (
          <Alert tone="info" title="Courier fee to confirm" className="mt-4">
            We&apos;ll confirm the upcountry courier fee with you on WhatsApp. You pay once the total is final.
          </Alert>
        )}

        {needsPayment && !order.deliveryFeePending && (
          <PaymentPanel
            token={order.trackingToken}
            status={order.paymentStatus}
            methodLabel={paymentMethodLabel[order.paymentMethod]}
            totalLabel={ugx(order.totalUgx)}
            testMode={provider.isSandbox}
            available={provider.supports(order.paymentMethod)}
          />
        )}

        {order.status !== 'CANCELLED' && (
          <ol className="mt-6 space-y-0" aria-label="Order progress">
            {ORDER_STEPS.map((s, i) => {
              const ev = reached(s)
              const done = currentIdx >= i
              const isCurrent = currentIdx === i
              return (
                <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < ORDER_STEPS.length - 1 && (
                    <span aria-hidden="true" className={`absolute left-[13px] top-7 h-[calc(100%-20px)] w-0.5 ${currentIdx > i ? 'bg-mocha' : 'bg-line'}`} />
                  )}
                  <span
                    aria-hidden="true"
                    className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                      done ? 'border-mocha bg-mocha text-cream' : 'border-line bg-paper'
                    } ${isCurrent ? 'ring-4 ring-blush' : ''}`}
                  >
                    {done && <IconCheck size={15} />}
                  </span>
                  <div>
                    <p className={`font-semibold ${done ? '' : 'text-muted'}`}>
                      {orderStatusLabel[s]}
                      <span className="sr-only">{done ? (isCurrent ? ' — current step' : ' — done') : ' — not yet'}</span>
                    </p>
                    {ev && <p className="text-sm text-muted">{dateTime(ev.createdAt)}</p>}
                    {s === 'ON_THE_WAY' && done && order.riderName && (
                      <p className="text-sm text-muted">Rider: {order.riderName}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          {order.riderPhone && order.status === 'ON_THE_WAY' ? (
            <ButtonLink href={`tel:${order.riderPhone}`} external={false}>
              <IconCall size={18} /> Call rider
            </ButtonLink>
          ) : null}
          <ButtonLink
            href={waLink(wa, waMessages.orderHelp(order.reference))}
            external
            variant="secondary"
            className={order.riderPhone && order.status === 'ON_THE_WAY' ? '' : 'col-span-2'}
          >
            <IconWhatsApp size={18} /> Get help
          </ButtonLink>
        </div>

        <section aria-labelledby="items-title" className="card mt-6 p-5">
          <h2 id="items-title" className="font-sans text-[16px] font-bold">What you ordered</h2>
          <ul className="mt-2 space-y-1.5 text-[15px]">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.productName} · {i.variantLabel}
                  {i.quantity > 1 ? ` × ${i.quantity}` : ''}
                </span>
                <span>{ugx(i.lineTotalUgx)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[15px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{ugx(order.subtotalUgx)}</dd></div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd>{order.deliveryFeePending ? 'To be confirmed' : ugx(order.deliveryFeeUgx ?? 0)}</dd>
            </div>
            <div className="flex justify-between text-[17px] font-bold"><dt>Total</dt><dd>{ugx(order.totalUgx)}</dd></div>
          </dl>
        </section>
        <p className="mt-4 text-center text-[13px] text-muted">This page opens from your SMS or WhatsApp link. No login needed.</p>
      </div>
    </div>
  )
}
