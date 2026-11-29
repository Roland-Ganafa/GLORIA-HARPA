import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { dateTime, ugx } from '@/lib/format'
import { channelLabel } from '@/lib/labels'
import { displayPhone, waDigits } from '@/lib/phone'
import { waLink } from '@/lib/whatsapp'
import { ButtonLink } from '@/components/ui/primitives'
import { IconWhatsApp } from '@/components/ui/icons'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { OrderStatusPill, PageHeader, Panel, PaymentStatusPill } from '@/components/admin/ui'
import { logCommunicationAction } from '../../../actions'

export const metadata = { title: 'Customer' }

export default async function CustomerPage({ params }: { params: { id: string } }) {
  const user = await requireAdminPage('customers.view')
  const c = await db.customer.findUnique({
    where: { id: params.id },
    include: {
      orders: { orderBy: { createdAt: 'desc' } },
      communications: { orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true } } } },
    },
  })
  if (!c) notFound()
  const spent = c.orders.filter((o) => o.status !== 'CANCELLED').reduce((s, o) => s + o.totalUgx, 0)
  return (
    <>
      <Link href="/admin/customers" className="inline-flex h-11 items-center text-sm font-semibold underline">All customers</Link>
      <PageHeader
        title={c.name}
        description={`${displayPhone(c.phone)} · customer since ${dateTime(c.createdAt)} · ${ugx(spent)} spent`}
        actions={
          <ButtonLink href={waLink(waDigits(c.phone), `Hi ${c.name.split(' ')[0]}!`)} external size="sm" variant="secondary">
            <IconWhatsApp size={18} /> WhatsApp
          </ButtonLink>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title={`Orders (${c.orders.length})`}>
          <ul className="divide-y divide-line text-[15px]">
            {c.orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline">{o.reference}</Link>
                  <span className="text-muted"> · {dateTime(o.createdAt)} · {channelLabel[o.channel]}</span>
                </span>
                <span className="flex items-center gap-2">
                  {ugx(o.totalUgx)} <OrderStatusPill status={o.status} /> <PaymentStatusPill status={o.paymentStatus} />
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Conversation notes">
          {can(user.role, 'orders.manage') && (
            <ActionForm action={logCommunicationAction} resetOnSuccess className="mb-3 space-y-2">
              <input type="hidden" name="customerId" value={c.id} />
              <label htmlFor="channel" className="sr-only">Channel</label>
              <select id="channel" name="channel" className="field-input h-11">
                <option value="whatsapp">WhatsApp</option>
                <option value="call">Call</option>
                <option value="sms">SMS</option>
                <option value="in_person">In person</option>
              </select>
              <label htmlFor="summary" className="sr-only">Note</label>
              <textarea id="summary" name="summary" className="field-input" maxLength={1000} placeholder="What was said?" />
              <Submit variant="secondary">Save note</Submit>
            </ActionForm>
          )}
          <ul className="space-y-2 text-sm">
            {c.communications.map((m) => (
              <li key={m.id}>
                <span className="font-semibold capitalize">{m.channel.replace('_', ' ')}</span>
                <span className="text-muted"> · {dateTime(m.createdAt)}{m.user ? ` · ${m.user.name}` : ''}</span>
                <span className="block">{m.summary}</span>
              </li>
            ))}
            {!c.communications.length && <li className="text-muted">No notes yet.</li>}
          </ul>
        </Panel>
      </div>
    </>
  )
}
