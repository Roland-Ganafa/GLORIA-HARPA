import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { dateTime } from '@/lib/format'
import { displayPhone } from '@/lib/phone'
import { ButtonLink } from '@/components/ui/primitives'
import { PageHeader, Table, Unavailable, td, th } from '@/components/admin/ui'

export const metadata = { title: 'Waitlist' }

export default async function WaitlistAdmin() {
  await requireAdminPage('waitlist.view')
  const entries = await db.waitlistEntry.findMany({ orderBy: { createdAt: 'desc' }, take: 1000 })
  const optIns = entries.filter((e) => e.marketingOptIn).length
  return (
    <>
      <PageHeader
        title="Waitlist"
        description={`${entries.length} sign-up(s). ${optIns} also agreed to news and offers — only message the others about the launch itself.`}
        actions={entries.length ? <ButtonLink href="/admin/waitlist/export" size="sm" variant="secondary">Download CSV</ButtonLink> : undefined}
      />
      {entries.length ? (
        <Table caption="Waitlist sign-ups">
          <thead>
            <tr>
              <th className={th}>Name</th>
              <th className={th}>Contact</th>
              <th className={th}>Interest</th>
              <th className={th}>News &amp; offers</th>
              <th className={th}>Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {entries.map((e) => (
              <tr key={e.id}>
                <td className={td}>{e.name ?? '—'}</td>
                <td className={td}>
                  {e.phone && <span className="block">{displayPhone(e.phone)}</span>}
                  {e.email && <span className="block">{e.email}</span>}
                </td>
                <td className={td}>{e.interest ?? '—'}</td>
                <td className={td}>{e.marketingOptIn ? 'Yes' : 'No'}</td>
                <td className={td}>{dateTime(e.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Unavailable>No sign-ups yet. Share gloriaharpa.store/waitlist.</Unavailable>
      )}
    </>
  )
}
