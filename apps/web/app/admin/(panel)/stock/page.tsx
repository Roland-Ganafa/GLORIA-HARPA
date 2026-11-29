import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { dateTime } from '@/lib/format'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { GenericPill, PageHeader, Panel, Table, Unavailable, td, th } from '@/components/admin/ui'
import { adjustStockAction, setReorderLevelAction } from '../../actions'

export const metadata = { title: 'Stock' }

const reasonLabel: Record<string, string> = {
  RESTOCK: 'Restock',
  SALE: 'Sale',
  ADJUSTMENT: 'Adjustment',
  RETURN: 'Return',
  CANCELLATION: 'Cancelled order',
}

export default async function StockPage() {
  const user = await requireAdminPage('stock.view')
  const manage = can(user.role, 'stock.manage')
  const [variants, movements] = await Promise.all([
    db.productVariant.findMany({
      include: { product: { select: { name: true, status: true, sortOrder: true } } },
      orderBy: [{ product: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
    }),
    db.stockMovement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 40,
      include: { variant: { include: { product: { select: { name: true } } } }, order: { select: { reference: true } }, user: { select: { name: true } } },
    }),
  ])
  const low = variants.filter((v) => v.isActive && v.stockQty > 0 && v.stockQty <= v.reorderLevel)
  const out = variants.filter((v) => v.isActive && v.stockQty <= 0)

  return (
    <>
      <PageHeader
        title="Stock"
        description="Orders from the website and logged WhatsApp orders take stock automatically. Use this page for deliveries, counts and corrections."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <GenericPill tone={out.length ? 'bad' : 'good'}>{out.length} sold out</GenericPill>
        <GenericPill tone={low.length ? 'warn' : 'good'}>{low.length} at or below reorder level</GenericPill>
      </div>

      {variants.length ? (
        <Table caption="Stock by product size">
          <thead>
            <tr>
              <th className={th}>Product</th>
              <th className={th}>In stock</th>
              <th className={th}>Reorder level</th>
              {manage && <th className={th}>Update stock</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {variants.map((v) => (
              <tr key={v.id} className={v.isActive ? '' : 'opacity-60'}>
                <td className={td}>
                  <span className="font-semibold">{v.product.name}</span>
                  <span className="block text-muted">{v.label} · {v.sku}{v.isActive ? '' : ' · inactive'}</span>
                </td>
                <td className={td}>
                  <span className="text-[18px] font-bold">{v.stockQty}</span>
                  <span className="mt-1 block">
                    {v.stockQty <= 0 ? <GenericPill tone="bad">Sold out</GenericPill> : v.stockQty <= v.reorderLevel ? <GenericPill tone="warn">Reorder</GenericPill> : <GenericPill tone="good">OK</GenericPill>}
                  </span>
                </td>
                <td className={td}>
                  {manage ? (
                    <ActionForm action={setReorderLevelAction} className="flex items-center gap-2">
                      <input type="hidden" name="variantId" value={v.id} />
                      <label htmlFor={`r-${v.id}`} className="sr-only">Reorder level for {v.product.name} {v.label}</label>
                      <input id={`r-${v.id}`} name="reorderLevel" defaultValue={v.reorderLevel} inputMode="numeric" className="field-input h-11 w-20" />
                      <Submit variant="ghost">Save</Submit>
                    </ActionForm>
                  ) : (
                    v.reorderLevel
                  )}
                </td>
                {manage && (
                  <td className={td}>
                    <ActionForm action={adjustStockAction} resetOnSuccess className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="variantId" value={v.id} />
                      <label htmlFor={`m-${v.id}`} className="sr-only">Type of change</label>
                      <select id={`m-${v.id}`} name="mode" className="field-input h-11 w-36" defaultValue="add">
                        <option value="add">Add / remove</option>
                        <option value="count">Set exact count</option>
                      </select>
                      <label htmlFor={`a-${v.id}`} className="sr-only">Amount</label>
                      <input id={`a-${v.id}`} name="amount" required inputMode="numeric" placeholder="+10 or -2" className="field-input h-11 w-28" />
                      <label htmlFor={`re-${v.id}`} className="sr-only">Reason</label>
                      <select id={`re-${v.id}`} name="reason" className="field-input h-11 w-32" defaultValue="RESTOCK">
                        <option value="RESTOCK">Restock</option>
                        <option value="ADJUSTMENT">Adjustment</option>
                        <option value="RETURN">Return</option>
                      </select>
                      <label htmlFor={`n-${v.id}`} className="sr-only">Note</label>
                      <input id={`n-${v.id}`} name="note" placeholder="Note" maxLength={200} className="field-input h-11 w-36" />
                      <Submit>Apply</Submit>
                    </ActionForm>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Unavailable>No products yet.</Unavailable>
      )}

      <Panel title="Recent stock movements" className="mt-6">
        {movements.length ? (
          <ul className="divide-y divide-line text-[14px]">
            {movements.map((m) => (
              <li key={m.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <strong>{m.delta > 0 ? `+${m.delta}` : m.delta}</strong> {m.variant.product.name} · {m.variant.label} — {reasonLabel[m.reason]}
                  {m.order ? ` (${m.order.reference})` : ''}
                  {m.note ? ` · ${m.note}` : ''}
                </span>
                <span className="text-muted">
                  Balance {m.balance} · {dateTime(m.createdAt)}{m.user ? ` · ${m.user.name}` : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Unavailable>No stock movements yet.</Unavailable>
        )}
      </Panel>
    </>
  )
}
