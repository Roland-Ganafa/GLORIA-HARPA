import { db } from '@/lib/db'
import { getAdminUser } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { audit } from '@/lib/audit'

/** CSV export; cells are escaped and formula-prefixed values neutralised (CSV injection). */
function cell(v: string | null | boolean | Date) {
  if (v === null) return ''
  let s = v instanceof Date ? v.toISOString() : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

export async function GET() {
  const user = await getAdminUser()
  if (!user || !can(user.role, 'waitlist.view')) return new Response('Forbidden', { status: 403 })
  const rows = await db.waitlistEntry.findMany({ orderBy: { createdAt: 'asc' } })
  const csv = [
    'name,phone,email,interest,news_and_offers,joined',
    ...rows.map((r) => [r.name, r.phone, r.email, r.interest, r.marketingOptIn, r.createdAt].map(cell).join(',')),
  ].join('\r\n')
  await audit(user.id, 'waitlist.export', 'waitlist', null, { rows: rows.length })
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="gloria-harpa-waitlist.csv"',
      'Cache-Control': 'no-store',
    },
  })
}
