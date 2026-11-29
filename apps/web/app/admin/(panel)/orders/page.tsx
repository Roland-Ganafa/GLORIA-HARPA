import Link from 'next/link'
import type { OrderStatus, Prisma, SalesChannel } from '@prisma/client'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { dateTime, ugx } from '@/lib/format'
import { channelLabel, orderStatusLabel, paymentMethodLabel } from '@/lib/labels'
import { displayPhone } from '@/lib/phone'
import { ButtonLink } from '@/components/ui/primitives'
import { OrderStatusPill, PageHeader, PaymentStatusPill, Table, Unavailable, td, th } from '@/components/admin/ui'

export const metadata = { title: 'Orders' }

const STATUSES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PACKED', 'ON_THE_WAY', 'DELIVERED', 'CANCELLED']
const CHANNELS: SalesChannel[] = ['WEBSITE', 'WHATSAPP', 'YO_PLUG']

export default async function OrdersPage({ searchParams }: { searchParams: { status?: string; channel?: string; q?: string } }) {
  const user = await requireAdminPage('orders.view')
  const where: Prisma.OrderWhereInput = {}
  if (STATUSES.includes(searchParams.status as OrderStatus)) where.status = searchParams.status as OrderStatus
  if (CHANNELS.includes(searchParams.channel as SalesChannel)) where.channel = searchParams.channel as SalesChannel
  const q = (searchParams.q ?? '').trim().slice(0, 60)
  if (q) {
    where.OR = [
      { reference: { contains: q, mode: 'insensitive' } },
      { customerName: { contains: q, mode: 'insensitive' } },
      { customerPhone: { contains: q.replace(/\D/g, '') || q } },
    ]
  }
  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { _count: { select: { items: true } } },
  })

  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    const merged = { status: searchParams.status, channel: searchParams.channel, q: searchParams.q, ...patch }
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v))
    const s = p.toString()
    return `/admin/orders${s ? `?${s}` : ''}`
  }
  const chip = (active: boolean) =>
    `inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium ${active ? 'border-mocha bg-mocha text-cream' : 'border-line bg-paper hover:border-mocha'}`

  return (
    <>
      <PageHeader
        title="Orders"
        description="Web orders arrive here automatically. Log WhatsApp orders so stock and sales stay accurate."
        actions={can(user.role, 'orders.create') ? <ButtonLink href="/admin/orders/new" size="sm">Log a WhatsApp order</ButtonLink> : undefined}
      />
      <form className="mb-3 flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search orders</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by reference, name or phone" className="field-input h-11 max-w-sm" />
        {searchParams.status && <input type="hidden" name="status" value={searchParams.status} />}
        {searchParams.channel && <input type="hidden" name="channel" value={searchParams.channel} />}
        <button className="h-11 rounded-full border border-mocha px-4 text-sm font-semibold">Search</button>
      </form>
      <nav aria-label="Filter by status" className="no-scrollbar -mx-4 mb-2 flex gap-2 overflow-x-auto px-4">
        <Link href={link({ status: undefined })} className={chip(!where.status)}>All</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={link({ status: s })} className={chip(where.status === s)} aria-current={where.status === s ? 'true' : undefined}>
            {orderStatusLabel[s]}
          </Link>
        ))}
      </nav>
      <nav aria-label="Filter by channel" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        <Link href={link({ channel: undefined })} className={chip(!where.channel)}>All channels</Link>
        {CHANNELS.map((c) => (
          <Link key={c} href={link({ channel: c })} className={chip(where.channel === c)}>{channelLabel[c]}</Link>
        ))}
      </nav>

      {orders.length ? (
        <Table caption="Orders">
          <thead>
            <tr>
              <th className={th}>Order</th>
              <th className={th}>Customer</th>
              <th className={th}>Total</th>
              <th className={th}>Payment</th>
              <th className={th}>Status</th>
              <th className={th}>Channel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-softblush/40">
                <td className={td}>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold underline-offset-2 hover:underline">{o.reference}</Link>
                  <span className="block text-muted">{dateTime(o.createdAt)}</span>
                </td>
                <td className={td}>
                  {o.customerName}
                  <span className="block text-muted">{displayPhone(o.customerPhone)} · {o.deliveryZoneName}</span>
                </td>
                <td className={td}>
                  {ugx(o.totalUgx)}
                  {o.deliveryFeePending && <span className="block text-[12px] text-muted">+ courier fee to set</span>}
                </td>
                <td className={td}>
                  <PaymentStatusPill status={o.paymentStatus} />
                  <span className="mt-1 block text-muted">{paymentMethodLabel[o.paymentMethod]}</span>
                </td>
                <td className={td}><OrderStatusPill status={o.status} /></td>
                <td className={td}>{channelLabel[o.channel]}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Unavailable>No orders match.</Unavailable>
      )}
    </>
  )
}
