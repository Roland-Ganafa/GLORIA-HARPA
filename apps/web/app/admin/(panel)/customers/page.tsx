import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { dateOnly, ugx } from '@/lib/format'
import { displayPhone } from '@/lib/phone'
import { PageHeader, Table, Unavailable, td, th } from '@/components/admin/ui'

export const metadata = { title: 'Customers' }

export default async function CustomersPage({ searchParams }: { searchParams: { q?: string } }) {
  await requireAdminPage('customers.view')
  const q = (searchParams.q ?? '').trim().slice(0, 60)
  const customers = await db.customer.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { phone: { contains: q.replace(/\D/g, '') || q } }] } : {},
    include: {
      orders: { where: { status: { not: 'CANCELLED' } }, select: { totalUgx: true, createdAt: true, channel: true }, orderBy: { createdAt: 'desc' } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 200,
  })
  return (
    <>
      <PageHeader title="Customers" description="Created automatically from orders (web, WhatsApp and Yo Plug). No customer accounts or passwords." />
      <form className="mb-4 flex gap-2" role="search">
        <label htmlFor="q" className="sr-only">Search customers</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by name or phone" className="field-input h-11 max-w-sm" />
        <button className="h-11 rounded-full border border-mocha px-4 text-sm font-semibold">Search</button>
      </form>
      {customers.length ? (
        <Table caption="Customers">
          <thead>
            <tr>
              <th className={th}>Customer</th>
              <th className={th}>Orders</th>
              <th className={th}>Total spent</th>
              <th className={th}>Last order</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className={td}>
                  <Link href={`/admin/customers/${c.id}`} className="font-semibold hover:underline">{c.name}</Link>
                  <span className="block text-muted">{displayPhone(c.phone)}</span>
                </td>
                <td className={td}>
                  {c.orders.length}
                  {c.orders.length >= 2 && <span className="ml-2 rounded-full bg-softblush px-2 py-0.5 text-[12px] font-semibold">Repeat buyer</span>}
                </td>
                <td className={td}>{ugx(c.orders.reduce((s, o) => s + o.totalUgx, 0))}</td>
                <td className={td}>{c.orders[0] ? dateOnly(c.orders[0].createdAt) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Unavailable>{q ? 'No customers match.' : 'No customers yet. They appear here when orders come in.'}</Unavailable>
      )}
    </>
  )
}
