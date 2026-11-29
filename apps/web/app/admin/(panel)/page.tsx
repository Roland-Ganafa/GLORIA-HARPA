import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { dashboardMetrics, launchChecklist, quizInsights, reorderAlerts, slowMovers } from '@/lib/analytics'
import { variantMargin } from '@/lib/pricing'
import { percent, ugx } from '@/lib/format'
import { budgetLabel, channelLabel, familyLabel, occasionLabel, strengthLabel } from '@/lib/labels'
import { Alert, ButtonLink } from '@/components/ui/primitives'
import { GenericPill, PageHeader, Panel, ProductStatusPill, Stat, Table, Unavailable, td, th } from '@/components/admin/ui'

export const metadata = { title: 'Dashboard' }

function Bars({ rows, total }: { rows: { label: string; count: number }[]; total: number }) {
  if (!total) return <Unavailable>No answers yet.</Unavailable>
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between text-sm"><span>{r.label}</span><span className="font-semibold">{r.count} ({percent(r.count / total)})</span></div>
          <div className="mt-1 h-2 rounded-full bg-softblush" aria-hidden="true">
            <div className="h-2 rounded-full bg-mocha" style={{ width: `${(r.count / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default async function Dashboard({ searchParams }: { searchParams: { denied?: string } }) {
  const user = await requireAdminPage('dashboard.view')
  const showCosts = can(user.role, 'costs.view')
  const [m, alerts, quiz, waitlistCount, checklist, variants] = await Promise.all([
    dashboardMetrics(),
    reorderAlerts(),
    quizInsights(),
    db.waitlistEntry.count(),
    launchChecklist(),
    db.productVariant.findMany({
      where: { isActive: true },
      include: { product: { select: { id: true, name: true, status: true, sortOrder: true } } },
      orderBy: [{ product: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
    }),
  ])
  const slow = await slowMovers(m.soldVariantIds)
  const todo = checklist.filter((c) => c.todo > 0)

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name.split(' ')[0]}`}
        description="Your shop at a glance. Every number comes from real orders — dashes mean there's no data yet."
        actions={can(user.role, 'orders.create') ? <ButtonLink href="/admin/orders/new" size="sm">Log a WhatsApp order</ButtonLink> : undefined}
      />
      {searchParams.denied && <Alert tone="warning" className="mb-4">Your role doesn&apos;t have access to that page.</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sales this week" value={m.salesWeek === null ? 'UGX —' : ugx(m.salesWeek)} hint={`${m.ordersWeek} order${m.ordersWeek === 1 ? '' : 's'}`} />
        <Stat
          label="Gross margin"
          value={showCosts ? (m.grossMargin === null ? '— %' : percent(m.grossMargin, 1)) : 'Hidden'}
          hint={showCosts ? (m.uncostedLines ? `${m.uncostedLines} sale line(s) missing costs` : 'Last 30 days') : 'Owner and managers only'}
        />
        <Stat label="Avg. order" value={m.aov === null ? 'UGX —' : ugx(m.aov)} hint="This week" />
        <Stat label="Repeat buyers" value={m.repeatRate === null ? '— %' : percent(m.repeatRate)} hint={`${m.customersWithOrders} customer(s) with orders`} />
      </div>

      {m.pendingCount > 0 && (
        <Alert tone="warning" className="mt-4">
          {m.pendingCount} order{m.pendingCount === 1 ? '' : 's'} waiting for payment or a courier quote.{' '}
          <Link href="/admin/orders?status=PENDING" className="font-semibold underline">Review</Link>
        </Alert>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Panel title="Orders by channel (30 days)">
          <ul className="space-y-2 text-[15px]">
            {(['WEBSITE', 'WHATSAPP', 'YO_PLUG'] as const).map((c) => (
              <li key={c} className="flex justify-between">
                <span>{channelLabel[c]}</span>
                <span className="font-semibold">{m.channels[c].orders} · {ugx(m.channels[c].revenue)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Reorder alerts">
          {alerts.length ? (
            <ul className="space-y-2 text-[15px]">
              {alerts.slice(0, 6).map((v) => (
                <li key={v.id} className="flex justify-between gap-2">
                  <span>{v.product.name} · {v.label}</span>
                  <span className="font-semibold">{v.stockQty <= 0 ? 'Sold out' : `${v.stockQty} left`}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Unavailable>Nothing below its reorder level.</Unavailable>
          )}
          <Link href="/admin/stock" className="mt-3 inline-flex h-11 items-center text-sm font-semibold underline">Manage stock</Link>
        </Panel>
        <Panel title="Waitlist sign-ups">
          <p className="text-[34px] font-bold">{waitlistCount}</p>
          {can(user.role, 'waitlist.view') && <Link href="/admin/waitlist" className="inline-flex h-11 items-center text-sm font-semibold underline">See the list</Link>}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Best sellers (30 days)">
          {m.bestSellers.length ? (
            <ol className="space-y-2 text-[15px]">
              {m.bestSellers.map((b, i) => (
                <li key={b.name} className="flex justify-between gap-2">
                  <span>{i + 1}. {b.name}</span>
                  <span className="font-semibold">{b.units} sold</span>
                </li>
              ))}
            </ol>
          ) : (
            <Unavailable>No sales in the last 30 days yet.</Unavailable>
          )}
        </Panel>
        <Panel title="Slow movers">
          {slow.length ? (
            <ul className="space-y-2 text-[15px]">
              {slow.slice(0, 6).map((v) => (
                <li key={v.id} className="flex justify-between gap-2">
                  <span>{v.product.name} · {v.label}</span>
                  <span className="text-muted">{v.stockQty} in stock, no sales in 30 days</span>
                </li>
              ))}
            </ul>
          ) : (
            <Unavailable>No slow movers (live for 2+ weeks with no sales).</Unavailable>
          )}
        </Panel>
      </div>

      <Panel title="Products and margins" className="mt-4">
        <Table caption="Products, costs, prices and margins">
          <thead>
            <tr>
              <th className={th}>Product</th>
              {showCosts && <th className={th}>Cost</th>}
              {showCosts && <th className={th}>Pack</th>}
              <th className={th}>Price</th>
              {showCosts && <th className={th}>Margin</th>}
              <th className={th}>Stock</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {variants.map((v) => {
              const mg = variantMargin(v)
              return (
                <tr key={v.id}>
                  <td className={td}>
                    <Link href={`/admin/products/${v.product.id}`} className="font-semibold hover:underline">{v.product.name}</Link>
                    <span className="block text-muted">{v.label}</span>
                  </td>
                  {showCosts && <td className={td}>{v.costUgx === null ? <span className="text-muted">Not set</span> : ugx(v.costUgx)}</td>}
                  {showCosts && <td className={td}>{v.packagingCostUgx === null ? <span className="text-muted">Not set</span> : ugx(v.packagingCostUgx)}</td>}
                  <td className={td}>
                    {ugx(v.priceUgx)}
                    {v.priceUgx !== null && !v.priceConfirmed && <span className="block text-[12px] text-muted">Planning price</span>}
                  </td>
                  {showCosts && (
                    <td className={td}>
                      {mg.marginUgx === null ? (
                        <span className="text-muted">Needs {mg.missing.join(' + ')}</span>
                      ) : (
                        <>{ugx(mg.marginUgx)} <span className="text-muted">({percent(mg.marginPct, 1)})</span></>
                      )}
                    </td>
                  )}
                  <td className={td}>{v.stockQty}</td>
                  <td className={td}><ProductStatusPill status={v.product.status} /></td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      </Panel>

      <Panel title={`Quiz insights (${quiz.total} answer${quiz.total === 1 ? '' : 's'})`} className="mt-4">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div><h3 className="mb-2 font-sans text-sm font-bold">Scent family</h3><Bars total={quiz.total} rows={quiz.byFamily.map((r) => ({ label: familyLabel[r.key], count: r.count }))} /></div>
          <div><h3 className="mb-2 font-sans text-sm font-bold">Budget</h3><Bars total={quiz.total} rows={quiz.byBudget.map((r) => ({ label: budgetLabel[r.key], count: r.count }))} /></div>
          <div><h3 className="mb-2 font-sans text-sm font-bold">Occasion</h3><Bars total={quiz.total} rows={quiz.byOccasion.map((r) => ({ label: occasionLabel[r.key], count: r.count }))} /></div>
          <div><h3 className="mb-2 font-sans text-sm font-bold">Strength</h3><Bars total={quiz.total} rows={quiz.byStrength.map((r) => ({ label: strengthLabel[r.key], count: r.count }))} /></div>
        </div>
        {quiz.topMatches.length > 0 && (
          <p className="mt-4 text-sm text-muted">Most matched: {quiz.topMatches.map((t) => `${t.name} (${t.count})`).join(', ')}</p>
        )}
      </Panel>

      {todo.length > 0 && (
        <Panel title="Still to confirm before launch" className="mt-4">
          <ul className="grid gap-2 sm:grid-cols-2">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                <span className="text-[15px]">{c.label}</span>
                {c.todo ? <GenericPill tone="warn">{c.detail}</GenericPill> : <GenericPill tone="good">Done</GenericPill>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  )
}
