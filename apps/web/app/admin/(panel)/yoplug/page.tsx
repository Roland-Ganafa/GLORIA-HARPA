import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { appUrl } from '@/lib/settings'
import { dateTime } from '@/lib/format'
import { yoPlugMissingRequirements } from '@/lib/yoplug/sync'
import { channelLabel } from '@/lib/labels'
import { Alert } from '@/components/ui/primitives'
import { YoPlugLogo } from '@/components/ui/YoPlugLogo'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { GenericPill, PageHeader, Panel, Stat, Table, Unavailable, td, th } from '@/components/admin/ui'
import { yoPlugSyncAction } from '../../actions'

export const metadata = { title: 'Yo Plug sync' }

const stateLabel = {
  NOT_SYNCED: ['Not checked', 'neutral'],
  READY: ['Ready', 'good'],
  NEEDS_ATTENTION: ['Needs attention', 'warn'],
  SYNCED: ['Synced', 'good'],
  ERROR: ['Error', 'bad'],
} as const

export default async function YoPlugPage() {
  await requireAdminPage('yoplug.manage')
  const [state, products, logs, yoOrders] = await Promise.all([
    db.integrationState.findUnique({ where: { provider: 'yoplug' } }),
    db.product.findMany({ where: { yoPlugListed: true }, orderBy: { sortOrder: 'asc' } }),
    db.integrationLog.findMany({ where: { provider: 'yoplug' }, orderBy: { createdAt: 'desc' }, take: 15 }),
    db.order.count({ where: { channel: 'YO_PLUG' } }),
  ])
  const connected = state?.status === 'CONNECTED'
  const synced = products.filter((p) => p.yoPlugState === 'SYNCED').length
  const attention = products.filter((p) => p.yoPlugState === 'NEEDS_ATTENTION' || p.yoPlugState === 'ERROR').length
  const feed = `${appUrl()}/api/v1/catalog`

  return (
    <>
      <YoPlugLogo height={40} className="mb-2" />
      <PageHeader
        title="Yo Plug sync"
        description="Your dashboard is the single source of truth for products, prices and stock. Yo Plug helps people find you; your site closes the sale."
      />
      {!connected && (
        <Alert tone="warning" title="Not connected to Yo Plug yet" className="mb-4">
          Nothing is being sent to Yo Plug. The checks below prepare your catalogue so it&apos;s ready the moment the connection is set up.
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Connection" value={connected ? 'Connected' : state?.status === 'ERROR' ? 'Error' : 'Not connected'} />
        <Stat label="Last successful sync" value={state?.lastSuccessAt ? dateTime(state.lastSuccessAt) : 'Never'} hint={state?.lastAttemptAt ? `Last check ${dateTime(state.lastAttemptAt)}` : undefined} />
        <Stat label="Products synced" value={`${synced} / ${products.length}`} />
        <Stat label="Need attention" value={attention} hint={`${yoOrders} order(s) from ${channelLabel.YO_PLUG}`} />
      </div>

      <Panel title="Check and sync" className="mt-4">
        <p className="text-[15px] text-muted">{state?.message ?? 'Run a check to see which products are ready for Yo Plug.'}</p>
        <ActionForm action={yoPlugSyncAction} className="mt-3">
          <Submit>{connected ? 'Sync now' : 'Check products (nothing is sent)'}</Submit>
        </ActionForm>
      </Panel>

      <Panel title="Products on Yo Plug" className="mt-4">
        {products.length ? (
          <Table caption="Yo Plug product readiness">
            <thead>
              <tr><th className={th}>Product</th><th className={th}>State</th><th className={th}>What to fix</th><th className={th}>Last synced</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => {
                const [label, tone] = stateLabel[p.yoPlugState]
                return (
                  <tr key={p.id}>
                    <td className={td}><Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link></td>
                    <td className={td}><GenericPill tone={tone}>{label}</GenericPill></td>
                    <td className={td}>{p.yoPlugIssues.length ? p.yoPlugIssues.join(' · ') : <span className="text-muted">—</span>}</td>
                    <td className={td}>{p.yoPlugSyncedAt ? dateTime(p.yoPlugSyncedAt) : 'Never'}</td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        ) : (
          <Unavailable>No products are marked &quot;List on Yo Plug&quot;.</Unavailable>
        )}
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="What's needed to go live">
          <ul className="list-disc space-y-1 pl-5 text-[15px]">
            {yoPlugMissingRequirements().map((r) => <li key={r}>{r}</li>)}
          </ul>
          <p className="mt-3 text-sm text-muted">
            Already working: your public catalogue feed at <code className="break-all rounded bg-softblush px-1">{feed}</code> (live products only, no costs),
            and deep links tagged <code className="rounded bg-softblush px-1">?ref=yoplug</code> so orders show up as Yo Plug sales.
          </p>
        </Panel>
        <Panel title="Sync log">
          {logs.length ? (
            <ul className="space-y-2 text-sm">
              {logs.map((l) => (
                <li key={l.id}>
                  <span className={l.success ? 'text-ok' : 'text-muted'}>{l.success ? '✓' : '○'}</span> {l.message}
                  <span className="block text-muted">{dateTime(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Unavailable>No sync attempts yet.</Unavailable>
          )}
        </Panel>
      </div>
    </>
  )
}
