import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { dateTime, ugx } from '@/lib/format'
import { channelLabel, orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/labels'
import { displayPhone, waDigits } from '@/lib/phone'
import { nextStatuses } from '@/lib/orders/status'
import { orderMessage, statusTemplate } from '@/lib/notifications/service'
import { isOnlineMethod } from '@/lib/payments/types'
import { getPaymentProvider } from '@/lib/payments/providers'
import { waLink } from '@/lib/whatsapp'
import { Alert, ButtonLink } from '@/components/ui/primitives'
import { IconWhatsApp } from '@/components/ui/icons'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { GenericPill, OrderStatusPill, PageHeader, Panel, PaymentStatusPill } from '@/components/admin/ui'
import {
  logCommunicationAction,
  recordPaymentAction,
  requestPaymentAction,
  resendNotificationAction,
  setDeliveryFeeAction,
  updateOrderStatusAction,
} from '../../../actions'

export const metadata = { title: 'Order' }

export default async function OrderDetail({ params, searchParams }: { params: { id: string }; searchParams: { logged?: string } }) {
  const user = await requireAdminPage('orders.view')
  const order = await db.order.findUnique({
    where: { id: params.id },
    include: {
      items: true,
      statusEvents: { orderBy: { createdAt: 'asc' }, include: { user: { select: { name: true } } } },
      payments: { orderBy: { createdAt: 'desc' } },
      notifications: { orderBy: { createdAt: 'desc' }, take: 20 },
      communications: { orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true } } } },
      customer: { include: { _count: { select: { orders: true } } } },
    },
  })
  if (!order) notFound()
  const manage = can(user.role, 'orders.manage')
  const next = nextStatuses(order.status)
  const forward = next.filter((s) => s !== 'CANCELLED')
  const template = statusTemplate[order.status] ?? 'ORDER_RECEIVED'
  const manualMessage = orderMessage(template, order)
  const provider = getPaymentProvider()

  return (
    <>
      <Link href="/admin/orders" className="inline-flex h-11 items-center text-sm font-semibold underline">All orders</Link>
      <PageHeader
        title={`Order ${order.reference}`}
        description={`${channelLabel[order.channel]} · placed ${dateTime(order.createdAt)}`}
        actions={<ButtonLink href={`/track/${order.trackingToken}`} variant="secondary" size="sm" external>Customer tracking page</ButtonLink>}
      />
      {searchParams.logged && <Alert tone="success" className="mb-4">Order logged. Stock has been updated.</Alert>}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Panel title="Status">
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusPill status={order.status} />
              <PaymentStatusPill status={order.paymentStatus} />
              <GenericPill>{paymentMethodLabel[order.paymentMethod]}</GenericPill>
            </div>
            {manage && forward.length > 0 && (
              // key: remount when the status changes so the dropdown never keeps a stale choice
              <ActionForm key={`fwd-${order.status}`} action={updateOrderStatusAction} className="mt-4 space-y-3">
                <input type="hidden" name="orderId" value={order.id} />
                <div>
                  <label htmlFor="status" className="field-label">Move to</label>
                  <select id="status" name="status" className="field-input" defaultValue={forward[0]}>
                    {forward.map((s) => <option key={s} value={s}>{orderStatusLabel[s]}</option>)}
                  </select>
                </div>
                {(order.status === 'PACKED' || order.status === 'CONFIRMED') && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="riderName" className="field-label">Rider name <span className="font-normal text-muted">(optional)</span></label>
                      <input id="riderName" name="riderName" defaultValue={order.riderName ?? ''} className="field-input" maxLength={60} />
                    </div>
                    <div>
                      <label htmlFor="riderPhone" className="field-label">Rider phone <span className="font-normal text-muted">(optional)</span></label>
                      <input id="riderPhone" name="riderPhone" defaultValue={order.riderPhone ?? ''} className="field-input" inputMode="tel" maxLength={20} />
                    </div>
                  </div>
                )}
                <div>
                  <label htmlFor="note" className="field-label">Note <span className="font-normal text-muted">(required to confirm an unpaid online order)</span></label>
                  <input id="note" name="note" className="field-input" maxLength={300} />
                </div>
                <Submit>Update status</Submit>
              </ActionForm>
            )}
            {manage && next.includes('CANCELLED') && (
              <details className="mt-4 rounded-2xl border border-dashed border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold">Cancel this order</summary>
                <ActionForm key={`cancel-${order.status}`} action={updateOrderStatusAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="status" value="CANCELLED" />
                  <div className="min-w-[220px] flex-1">
                    <label htmlFor="cancel-note" className="field-label">Reason</label>
                    <input id="cancel-note" name="note" required className="field-input" maxLength={300} />
                  </div>
                  <Submit variant="danger" confirm={`Cancel ${order.reference}? Its stock goes back on the shelf.`}>Cancel order</Submit>
                </ActionForm>
                {order.paymentStatus === 'PAID' && <p className="mt-2 text-sm text-warn">This order is paid — arrange the refund with the customer separately.</p>}
              </details>
            )}
            {order.status === 'CANCELLED' && <p className="mt-3 text-sm text-muted">Cancelled orders return their stock automatically.</p>}
          </Panel>

          <Panel title="Items">
            <ul className="divide-y divide-line text-[15px]">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-2">
                  <span>
                    {i.productName} · {i.variantLabel} × {i.quantity}
                    {Array.isArray(i.giftSelection) && (
                      <span className="block text-sm text-muted">
                        Minis: {(i.giftSelection as { productName: string }[]).map((g) => g.productName).join(', ')}
                      </span>
                    )}
                    {i.giftNote && <span className="block text-sm italic text-muted">Gift note: “{i.giftNote}”</span>}
                  </span>
                  <span className="font-semibold">{ugx(i.lineTotalUgx)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-line pt-2 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{ugx(order.subtotalUgx)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery ({order.deliveryZoneName})</dt><dd>{order.deliveryFeePending ? 'To be set' : ugx(order.deliveryFeeUgx ?? 0)}</dd></div>
              <div className="flex justify-between font-bold"><dt>Total</dt><dd>{ugx(order.totalUgx)}</dd></div>
            </dl>
            {manage && order.deliveryFeePending && order.status !== 'CANCELLED' && (
              <ActionForm action={setDeliveryFeeAction} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="orderId" value={order.id} />
                <div>
                  <label htmlFor="fee" className="field-label">Courier fee (UGX)</label>
                  <input id="fee" name="fee" inputMode="numeric" required className="field-input w-40" />
                </div>
                <Submit>Set fee</Submit>
              </ActionForm>
            )}
          </Panel>

          <Panel title="Payment">
            {order.payments.length ? (
              <ul className="space-y-2 text-[15px]">
                {order.payments.map((p) => (
                  <li key={p.id} className="rounded-xl border border-line px-3 py-2">
                    <span className="font-semibold">{paymentStatusLabel[p.status]}</span> · {ugx(p.amountUgx)} via {p.provider}
                    {p.provider === 'mock' && <span className="text-muted"> (test mode)</span>}
                    <span className="block text-sm text-muted">
                      {dateTime(p.createdAt)}
                      {p.verifiedAt && ` · verified ${dateTime(p.verifiedAt)}`}
                      {p.failureReason && ` · ${p.failureReason}`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[15px] text-muted">No payment recorded yet.</p>
            )}
            {manage && order.paymentStatus !== 'PAID' && order.status !== 'CANCELLED' && (
              <div className="mt-4 space-y-3">
                {isOnlineMethod(order.paymentMethod) && provider.supports(order.paymentMethod) && !order.deliveryFeePending && order.paymentStatus !== 'PENDING' && (
                  <ActionForm action={requestPaymentAction}>
                    <input type="hidden" name="orderId" value={order.id} />
                    <Submit variant="secondary">Send payment prompt to customer</Submit>
                  </ActionForm>
                )}
                <ActionForm action={recordPaymentAction} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="orderId" value={order.id} />
                  <div className="min-w-[220px] flex-1">
                    <label htmlFor="paynote" className="field-label">Record money received outside the gateway</label>
                    <input id="paynote" name="note" placeholder="e.g. Cash from rider, MoMo ref 12345" className="field-input" maxLength={200} />
                  </div>
                  <Submit variant="secondary" confirm={`Mark ${order.reference} as paid (${ugx(order.totalUgx)})?`}>Mark as paid</Submit>
                </ActionForm>
              </div>
            )}
          </Panel>

          <Panel title="History">
            <ol className="space-y-2 text-[15px]">
              {order.statusEvents.map((e) => (
                <li key={e.id}>
                  <span className="font-semibold">{orderStatusLabel[e.status]}</span>
                  <span className="text-muted"> · {dateTime(e.createdAt)}{e.user ? ` · ${e.user.name}` : ''}</span>
                  {e.note && <span className="block text-sm">{e.note}</span>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Customer">
            <p className="font-semibold">{order.customerName}</p>
            <p className="text-[15px]">{displayPhone(order.customerPhone)}</p>
            <p className="mt-1 text-[15px] text-muted">{order.deliveryArea}, {order.deliveryZoneName}</p>
            <p className="mt-1 text-sm text-muted">{order.customer._count.orders} order(s) in total</p>
            {order.notes && <p className="mt-2 text-sm">Note: {order.notes}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink href={waLink(waDigits(order.customerPhone), manualMessage)} external size="sm" variant="secondary">
                <IconWhatsApp size={18} /> Message on WhatsApp
              </ButtonLink>
              <ButtonLink href={`/admin/customers/${order.customerId}`} size="sm" variant="ghost">Customer record</ButtonLink>
            </div>
            <p className="mt-2 text-[13px] text-muted">The WhatsApp button opens a chat with the latest update pre-filled, so you can send it yourself.</p>
          </Panel>

          <Panel title="Customer updates">
            {manage && (
              <ActionForm action={resendNotificationAction} className="mb-3">
                <input type="hidden" name="orderId" value={order.id} />
                <Submit variant="secondary">Send latest update again</Submit>
              </ActionForm>
            )}
            {order.notifications.length ? (
              <ul className="space-y-2 text-sm">
                {order.notifications.map((n) => (
                  <li key={n.id} className="rounded-xl border border-line px-3 py-2">
                    <span className="font-semibold">{n.channel}</span> · {n.template.replace(/_/g, ' ').toLowerCase()} ·{' '}
                    <span className={n.status === 'SENT' ? 'text-ok' : n.status === 'FAILED' ? 'text-danger' : 'text-muted'}>
                      {n.status === 'NOT_CONFIGURED' ? 'not sent — no provider connected' : n.status === 'LOGGED' ? 'not sent — dev log only' : n.status === 'SENT' ? 'accepted by provider' : n.status.toLowerCase()}
                    </span>
                    <span className="block text-muted">{dateTime(n.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No updates recorded.</p>
            )}
          </Panel>

          <Panel title="Conversation notes">
            {manage && (
              <ActionForm action={logCommunicationAction} resetOnSuccess className="space-y-3">
                <input type="hidden" name="orderId" value={order.id} />
                <input type="hidden" name="customerId" value={order.customerId} />
                <div className="flex gap-2">
                  <label htmlFor="channel" className="sr-only">Channel</label>
                  <select id="channel" name="channel" className="field-input h-11 w-36">
                    <option value="whatsapp">WhatsApp</option>
                    <option value="call">Call</option>
                    <option value="sms">SMS</option>
                    <option value="in_person">In person</option>
                  </select>
                  <label htmlFor="summary" className="sr-only">Note</label>
                  <input id="summary" name="summary" placeholder="What was said?" className="field-input h-11" maxLength={1000} />
                </div>
                <Submit variant="secondary">Save note</Submit>
              </ActionForm>
            )}
            <ul className="mt-3 space-y-2 text-sm">
              {order.communications.map((c) => (
                <li key={c.id}>
                  <span className="font-semibold capitalize">{c.channel.replace('_', ' ')}</span>
                  <span className="text-muted"> · {dateTime(c.createdAt)}{c.user ? ` · ${c.user.name}` : ''}</span>
                  <span className="block">{c.summary}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  )
}
