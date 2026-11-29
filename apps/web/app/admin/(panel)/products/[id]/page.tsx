import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can } from '@/lib/auth/permissions'
import { Alert, ButtonLink } from '@/components/ui/primitives'
import { PageHeader, Panel, ProductStatusPill } from '@/components/admin/ui'
import { ProductForm } from '@/components/admin/ProductForm'
import { VariantForm } from '@/components/admin/VariantForm'
import { ActionForm, Submit } from '@/components/admin/ActionForm'
import { BottleArt } from '@/components/store/BottleArt'
import { MonogramArt } from '@/components/store/MonogramArt'
import { isScentProduct } from '@/lib/catalog'
import { deleteImageAction, saveVariantAction, updateProductAction, uploadImageAction } from '../../../actions'

export const metadata = { title: 'Edit product' }

export default async function EditProductPage({ params, searchParams }: { params: { id: string }; searchParams: { created?: string } }) {
  const user = await requireAdminPage('products.manage')
  const [product, collections] = await Promise.all([
    db.product.findUnique({
      where: { id: params.id },
      include: { variants: { orderBy: { sortOrder: 'asc' } }, images: { orderBy: { sortOrder: 'asc' } } },
    }),
    db.collection.findMany({ orderBy: { sortOrder: 'asc' } }),
  ])
  if (!product) notFound()
  const showCosts = can(user.role, 'costs.view')

  return (
    <>
      <Link href="/admin/products" className="inline-flex h-11 items-center text-sm font-semibold underline">All products</Link>
      <PageHeader
        title={product.name}
        description={<span className="inline-flex items-center gap-2">Status: <ProductStatusPill status={product.status} /></span>}
        actions={product.status !== 'DRAFT' ? <ButtonLink href={`/products/${product.slug}`} external variant="secondary" size="sm">View in shop</ButtonLink> : undefined}
      />
      {searchParams.created && <Alert tone="success" className="mb-4">Product created{product.status === 'DRAFT' ? ' as a draft' : ''}. Add its sizes and photos below.</Alert>}

      <div className="space-y-8">
        <section aria-labelledby="sizes-title">
          <h2 id="sizes-title" className="mb-3 text-[26px]">Sizes, prices and costs</h2>
          <div className="space-y-4">
            {product.variants.map((v) => (
              <VariantForm key={v.id} action={saveVariantAction} productId={product.id} variant={v} showCosts={showCosts} />
            ))}
            <details className="rounded-card border border-dashed border-line p-4">
              <summary className="cursor-pointer text-[15px] font-semibold">Add a size</summary>
              <div className="mt-4">
                <VariantForm action={saveVariantAction} productId={product.id} showCosts={showCosts} />
              </div>
            </details>
          </div>
        </section>

        <section aria-labelledby="photos-title">
          <h2 id="photos-title" className="mb-3 text-[26px]">Photos</h2>
          <Panel>
            {product.images.length ? (
              <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {product.images.map((img) => (
                  <li key={img.id} className="rounded-2xl border border-line p-2">
                    <div className="relative aspect-square overflow-hidden rounded-xl bg-softblush">
                      <Image src={img.url} alt={img.alt} fill sizes="200px" className="object-cover" />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[13px] text-muted">{img.alt}</p>
                    <ActionForm action={deleteImageAction}>
                      <input type="hidden" name="imageId" value={img.id} />
                      <Submit variant="ghost" confirm="Remove this photo?">Remove</Submit>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mb-4 flex items-center gap-4 rounded-2xl bg-softblush p-4">
                {isScentProduct(product) ? <BottleArt size="sm" /> : <MonogramArt size="sm" />}
                <p className="text-sm">
                  No photos yet. The shop shows {isScentProduct(product) ? 'a bottle illustration' : 'the GH monogram'}, labelled as an illustration, until you add real photos (3–5 recommended).
                </p>
              </div>
            )}
            <ActionForm action={uploadImageAction} encType="multipart/form-data" resetOnSuccess className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <input type="hidden" name="productId" value={product.id} />
              <div>
                <label htmlFor="file" className="field-label">Photos (JPG, PNG or WebP, up to 5 MB each)</label>
                <input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp" multiple required className="block w-full text-sm file:mr-3 file:h-11 file:rounded-full file:border-0 file:bg-mocha file:px-4 file:font-semibold file:text-cream" />
              </div>
              <div>
                <label htmlFor="alt" className="field-label">Describe the photo</label>
                <input id="alt" name="alt" required maxLength={160} placeholder={`${product.name} on a blush background`} className="field-input" />
              </div>
              <Submit>Upload</Submit>
            </ActionForm>
            <p className="mt-2 text-[13px] text-muted">Photos are resized to 1600 px, converted to WebP and stripped of location data.</p>
          </Panel>
        </section>

        <section aria-labelledby="details-title">
          <h2 id="details-title" className="mb-3 text-[26px]">Details</h2>
          <ProductForm action={updateProductAction} product={product} collections={collections} />
        </section>
      </div>
    </>
  )
}
