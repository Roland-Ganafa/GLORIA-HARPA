import Link from 'next/link'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { GenericPill, PageHeader, Panel } from '@/components/admin/ui'
import { saveCollectionAction } from '../../actions'

export const metadata = { title: 'Collections' }

type C = { id: string; name: string; slug: string; eyebrow: string | null; tagline: string | null; description: string | null; sortOrder: number; isActive: boolean }

function CollectionFields({ c, nextOrder }: { c?: C; nextOrder: number }) {
  const f = (k: string) => `${c?.id ?? 'new'}-${k}`
  return (
    <>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={f('name')} className="field-label">Name</label>
          <input id={f('name')} name="name" required maxLength={40} defaultValue={c?.name ?? ''} placeholder="Handbags" className="field-input" />
        </div>
        <div>
          <label htmlFor={f('slug')} className="field-label">Web address</label>
          <input id={f('slug')} name="slug" maxLength={60} defaultValue={c?.slug ?? ''} placeholder="Leave blank to make one from the name" className="field-input" />
          <p className="field-hint">gloriaharpa.store/shop/{c?.slug ?? '…'}</p>
        </div>
        <div>
          <label htmlFor={f('eyebrow')} className="field-label">Small heading (optional)</label>
          <input id={f('eyebrow')} name="eyebrow" maxLength={40} defaultValue={c?.eyebrow ?? ''} placeholder="Carry it in style" className="field-input" />
        </div>
        <div>
          <label htmlFor={f('tagline')} className="field-label">One-line description (optional)</label>
          <input id={f('tagline')} name="tagline" maxLength={80} defaultValue={c?.tagline ?? ''} placeholder="Totes, clutches and crossbody bags" className="field-input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={f('description')} className="field-label">Longer description (optional)</label>
          <textarea id={f('description')} name="description" rows={2} maxLength={400} defaultValue={c?.description ?? ''} className="field-input" />
        </div>
        <div>
          <label htmlFor={f('sortOrder')} className="field-label">Order on the home page</label>
          <input id={f('sortOrder')} name="sortOrder" inputMode="numeric" defaultValue={c?.sortOrder ?? nextOrder} className="field-input" />
          <p className="field-hint">Lower numbers show first.</p>
        </div>
        <label className="flex min-h-[44px] items-center gap-2 self-end text-sm">
          <input type="checkbox" name="isActive" defaultChecked={c?.isActive ?? true} className="h-5 w-5 accent-[#3B2418]" />
          Show on the site
        </label>
      </div>
    </>
  )
}

export default async function CollectionsPage() {
  await requireAdminPage('products.manage')
  const collections = await db.collection.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { products: true } } },
  })
  const nextOrder = Math.max(0, ...collections.map((c) => c.sortOrder)) + 1

  return (
    <>
      <PageHeader
        title="Collections"
        description="Collections group your products in the shop (e.g. Signature, Glow Skincare, Handbags). Each one gets a card on the home page and its own shop page. Add products to a collection from Products → Add product."
      />

      <Panel title="New collection" className="mb-6">
        <ActionForm action={saveCollectionAction} resetOnSuccess>
          <CollectionFields nextOrder={nextOrder} />
          <Submit className="mt-4">Create collection</Submit>
        </ActionForm>
      </Panel>

      <div className="space-y-4">
        {collections.map((c) => (
          <Panel
            key={c.id}
            title={c.name}
            actions={
              <span className="flex flex-wrap items-center gap-2">
                <GenericPill tone={c.isActive ? 'good' : 'neutral'}>{c.isActive ? 'On the site' : 'Hidden'}</GenericPill>
                <GenericPill>{c._count.products} product{c._count.products === 1 ? '' : 's'}</GenericPill>
                {c.isActive && (
                  <Link href={`/shop/${c.slug}`} className="text-sm font-semibold underline underline-offset-2" target="_blank">
                    View
                  </Link>
                )}
              </span>
            }
          >
            <ActionForm action={saveCollectionAction}>
              <CollectionFields c={c} nextOrder={nextOrder} />
              <Submit variant="secondary" className="mt-4">Save</Submit>
            </ActionForm>
          </Panel>
        ))}
      </div>
    </>
  )
}
