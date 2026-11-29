import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { variantMargin } from '@/lib/pricing'
import { percent, ugx } from '@/lib/format'
import { ButtonLink } from '@/components/ui/primitives'
import { PageHeader, ProductStatusPill, Table, Unavailable, td, th } from '@/components/admin/ui'

export const metadata = { title: 'Products' }

export default async function ProductsPage() {
  const user = await requireAdminPage('products.view')
  const showCosts = can(user.role, 'costs.view')
  const products = await db.product.findMany({
    include: { collection: true, variants: { orderBy: { sortOrder: 'asc' } }, images: { where: { isPlaceholder: false }, take: 1 } },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
  return (
    <>
      <PageHeader
        title="Products"
        description="Draft products are hidden. Coming soon shows on the site without a buy button. Live products can be bought when priced and in stock."
        actions={can(user.role, 'products.manage') ? <ButtonLink href="/admin/products/new" size="sm">Add product</ButtonLink> : undefined}
      />
      {products.length ? (
        <Table caption="Products">
          <thead>
            <tr>
              <th className={th}>Product</th>
              <th className={th}>Sizes and prices</th>
              {showCosts && <th className={th}>Margin</th>}
              <th className={th}>Stock</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  {can(user.role, 'products.manage') ? (
                    <Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>
                  ) : (
                    <span className="font-semibold">{p.name}</span>
                  )}
                  <span className="block text-muted">
                    {p.collection.name}
                    {p.featured ? ' · Featured' : ''}
                    {!p.images.length ? ' · No photos yet' : ''}
                    {p.scentFamily && !p.notesConfirmed ? ' · Notes pending' : ''}
                  </span>
                </td>
                <td className={td}>
                  {p.variants.map((v) => (
                    <span key={v.id} className={`block ${v.isActive ? '' : 'text-muted line-through'}`}>
                      {v.label}: {ugx(v.priceUgx)}{v.priceUgx !== null && !v.priceConfirmed ? ' (planning)' : ''}
                    </span>
                  ))}
                  {!p.variants.length && <span className="text-muted">No sizes</span>}
                </td>
                {showCosts && (
                  <td className={td}>
                    {p.variants.map((v) => {
                      const m = variantMargin(v)
                      return <span key={v.id} className="block">{m.marginPct === null ? <span className="text-muted">Needs {m.missing.join(' + ')}</span> : percent(m.marginPct, 1)}</span>
                    })}
                  </td>
                )}
                <td className={td}>
                  {p.variants.map((v) => <span key={v.id} className="block">{v.stockQty}</span>)}
                </td>
                <td className={td}><ProductStatusPill status={p.status} /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Unavailable>No products yet.</Unavailable>
      )}
    </>
  )
}
