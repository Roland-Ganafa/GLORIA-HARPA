import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { dateTime, ugx } from '@/lib/format'
import { displayPhone } from '@/lib/phone'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { GenericPill, PageHeader, Panel, Unavailable } from '@/components/admin/ui'
import { bulkOrderStatusAction, resellerAccountAction, reviewApplicationAction } from '../../actions'

export const metadata = { title: 'Resellers' }

type BulkItem = { productName: string; label: string; quantity: number; wholesalePriceUgx: number | null }

export default async function ResellersAdmin() {
  await requireAdminPage('resellers.manage')
  const [apps, accounts, bulk] = await Promise.all([
    db.resellerApplication.findMany({ orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 100 }),
    db.wholesaleAccount.findMany({ orderBy: { createdAt: 'desc' } }),
    db.bulkOrderRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { account: true } }),
  ])
  const pending = apps.filter((a) => a.status === 'PENDING')
  const reviewed = apps.filter((a) => a.status !== 'PENDING')

  return (
    <>
      <PageHeader title="Resellers" description="Review applications, manage wholesale logins and handle bulk orders. Set wholesale prices on each product size." />

      <Panel title={`Applications waiting (${pending.length})`}>
        {pending.length ? (
          <ul className="space-y-4">
            {pending.map((a) => (
              <li key={a.id} className="rounded-2xl border border-line p-4">
                <p className="font-semibold">{a.name}{a.businessName ? ` · ${a.businessName}` : ''}</p>
                <p className="text-sm text-muted">
                  {displayPhone(a.phone)}{a.email ? ` · ${a.email}` : ''} · {a.location}{a.monthlyUnits ? ` · ~${a.monthlyUnits}/month` : ''} · {dateTime(a.createdAt)}
                </p>
                {a.message && <p className="mt-2 text-[15px]">{a.message}</p>}
                <ActionForm action={reviewApplicationAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="applicationId" value={a.id} />
                  <div className="min-w-[200px] flex-1">
                    <label htmlFor={`note-${a.id}`} className="field-label">Note (internal)</label>
                    <input id={`note-${a.id}`} name="note" className="field-input h-11" maxLength={300} />
                  </div>
                  <Submit name="decision" value="APPROVE">Approve and create login</Submit>
                  <Submit name="decision" value="REJECT" variant="danger" confirm="Decline this application?">Decline</Submit>
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <Unavailable>No applications waiting.</Unavailable>
        )}
      </Panel>

      <Panel title="Wholesale accounts" className="mt-4">
        {accounts.length ? (
          <ul className="divide-y divide-line">
            {accounts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span>
                  <span className="font-semibold">{a.name}</span>
                  <span className="block text-sm text-muted">{displayPhone(a.phone)} · since {dateTime(a.createdAt)}</span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <GenericPill tone={a.isActive ? 'good' : 'neutral'}>{a.isActive ? 'Active' : 'Deactivated'}</GenericPill>
                  <ActionForm action={resellerAccountAction} className="flex gap-2">
                    <input type="hidden" name="accountId" value={a.id} />
                    <Submit name="op" value="reset" variant="secondary" confirm="Issue a new access code? The old one stops working.">New code</Submit>
                    {a.isActive ? (
                      <Submit name="op" value="deactivate" variant="ghost">Deactivate</Submit>
                    ) : (
                      <Submit name="op" value="activate" variant="ghost">Reactivate</Submit>
                    )}
                  </ActionForm>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Unavailable>No wholesale accounts yet.</Unavailable>
        )}
      </Panel>

      <Panel title="Bulk order requests" className="mt-4">
        {bulk.length ? (
          <ul className="space-y-3">
            {bulk.map((b) => {
              const items = (b.items as BulkItem[]) ?? []
              const est = items.reduce((s, i) => s + (i.wholesalePriceUgx ?? 0) * i.quantity, 0)
              return (
                <li key={b.id} className="rounded-2xl border border-line p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-semibold">{b.account.name} · {displayPhone(b.account.phone)}</p>
                    <p className="text-sm text-muted">{dateTime(b.createdAt)}</p>
                  </div>
                  <ul className="mt-2 text-[15px]">
                    {items.map((i, idx) => (
                      <li key={idx}>{i.quantity} × {i.productName} · {i.label}{i.wholesalePriceUgx !== null ? ` @ ${ugx(i.wholesalePriceUgx)}` : ' (price on request)'}</li>
                    ))}
                  </ul>
                  <p className="mt-1 text-sm">Estimated: <strong>{ugx(est)}</strong></p>
                  {b.notes && <p className="mt-1 text-sm text-muted">{b.notes}</p>}
                  <ActionForm action={bulkOrderStatusAction} className="mt-3 flex flex-wrap items-center gap-2">
                    <input type="hidden" name="bulkId" value={b.id} />
                    <label htmlFor={`bs-${b.id}`} className="sr-only">Status</label>
                    <select id={`bs-${b.id}`} name="status" defaultValue={b.status} className="field-input h-11 w-44">
                      <option value="NEW">New</option>
                      <option value="IN_PROGRESS">In progress</option>
                      <option value="FULFILLED">Fulfilled</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                    <Submit variant="secondary">Update</Submit>
                  </ActionForm>
                  <p className="mt-2 text-[13px] text-muted">When you deliver a bulk order, record the stock out on the Stock page (or log it as an order) so counts stay right.</p>
                </li>
              )
            })}
          </ul>
        ) : (
          <Unavailable>No bulk orders yet.</Unavailable>
        )}
      </Panel>

      {reviewed.length > 0 && (
        <Panel title="Reviewed applications" className="mt-4">
          <ul className="divide-y divide-line text-[15px]">
            {reviewed.map((a) => (
              <li key={a.id} className="flex justify-between gap-2 py-2">
                <span>{a.name} · {displayPhone(a.phone)}</span>
                <GenericPill tone={a.status === 'APPROVED' ? 'good' : 'neutral'}>{a.status === 'APPROVED' ? 'Approved' : 'Declined'}</GenericPill>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  )
}
