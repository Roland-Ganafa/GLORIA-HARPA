'use client'

import { useState } from 'react'
import type { ProductVariant } from '@prisma/client'
import type { ActionState } from '@/app/admin/action-utils'
import { variantMargin } from '@/lib/pricing'
import { percent, ugx } from '@/lib/format'
import { ActionForm, Submit } from './ActionForm'

const num = (s: string): number | null => {
  const c = s.replace(/ugx/i, '').replace(/[,\s]/g, '')
  return c === '' || !/^\d+$/.test(c) ? null : Number(c)
}

/** One size of a product: price, costs (with live margin), stock settings. */
export function VariantForm({
  action,
  productId,
  variant,
  showCosts,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>
  productId: string
  variant?: ProductVariant
  showCosts: boolean
}) {
  const [price, setPrice] = useState(variant?.priceUgx?.toString() ?? '')
  const [cost, setCost] = useState(variant?.costUgx?.toString() ?? '')
  const [pack, setPack] = useState(variant?.packagingCostUgx?.toString() ?? '')
  const m = variantMargin({ priceUgx: num(price), costUgx: num(cost), packagingCostUgx: num(pack) })
  const id = variant?.id ?? 'new'
  const f = (k: string) => `v-${id}-${k}`

  return (
    <ActionForm action={action} className="card p-5" resetOnSuccess={!variant}>
      <input type="hidden" name="productId" value={productId} />
      {variant && <input type="hidden" name="variantId" value={variant.id} />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor={f('kind')} className="field-label">Type</label>
          <select id={f('kind')} name="kind" defaultValue={variant?.kind ?? 'FULL'} className="field-input">
            <option value="MINI">Mini</option>
            <option value="FULL">Full bottle</option>
            <option value="GIFT_BOX">Gift box</option>
            <option value="BODY_MIST">Body mist</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor={f('label')} className="field-label">Label</label>
          <input id={f('label')} name="label" required defaultValue={variant?.label ?? ''} placeholder="Full bottle" maxLength={40} className="field-input" />
        </div>
        <div>
          <label htmlFor={f('sku')} className="field-label">SKU</label>
          <input id={f('sku')} name="sku" required defaultValue={variant?.sku ?? ''} placeholder="GH-GOLD-FULL" maxLength={40} className="field-input" />
        </div>
        <div>
          <label htmlFor={f('sizeMl')} className="field-label">Size (ml)</label>
          <input id={f('sizeMl')} name="sizeMl" inputMode="numeric" defaultValue={variant?.sizeMl ?? ''} placeholder="To confirm" className="field-input" />
          <label className="mt-1 flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" name="sizeConfirmed" defaultChecked={variant?.sizeConfirmed} className="h-5 w-5 accent-[#3B2418]" /> Size confirmed
          </label>
        </div>

        <div>
          <label htmlFor={f('price')} className="field-label">Selling price (UGX)</label>
          <input id={f('price')} name="priceUgx" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className="field-input" />
          <label className="mt-1 flex min-h-[44px] items-center gap-2 text-sm">
            <input type="checkbox" name="priceConfirmed" defaultChecked={variant?.priceConfirmed} className="h-5 w-5 accent-[#3B2418]" /> Final price confirmed
          </label>
        </div>
        <div>
          <label htmlFor={f('priceNote')} className="field-label">Price note</label>
          <input id={f('priceNote')} name="priceNote" defaultValue={variant?.priceNote ?? ''} placeholder="Plan range 120k–150k" maxLength={60} className="field-input" />
        </div>
        {showCosts ? (
          <>
            <div>
              <label htmlFor={f('cost')} className="field-label">Product cost (UGX)</label>
              <input id={f('cost')} name="costUgx" inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Not set" className="field-input" />
            </div>
            <div>
              <label htmlFor={f('pack')} className="field-label">Packaging cost (UGX)</label>
              <input id={f('pack')} name="packagingCostUgx" inputMode="numeric" value={pack} onChange={(e) => setPack(e.target.value)} placeholder="Not set" className="field-input" />
            </div>
            <div>
              <label htmlFor={f('wholesale')} className="field-label">Wholesale price (UGX)</label>
              <input id={f('wholesale')} name="wholesalePriceUgx" inputMode="numeric" defaultValue={variant?.wholesalePriceUgx ?? ''} placeholder="On request" className="field-input" />
            </div>
            <div className="rounded-2xl bg-softblush px-4 py-3" aria-live="polite">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-rose">Gross margin</p>
              {m.marginUgx === null ? (
                <p className="text-sm">Add {m.missing.join(' and ')} to see it. Blank is treated as missing, not zero.</p>
              ) : (
                <p className="text-[18px] font-bold">
                  {ugx(m.marginUgx)} <span className="text-[15px] font-normal">({percent(m.marginPct, 1)})</span>
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Keep existing costs untouched when staff without cost access save. */}
            <input type="hidden" name="costUgx" value={variant?.costUgx ?? ''} />
            <input type="hidden" name="packagingCostUgx" value={variant?.packagingCostUgx ?? ''} />
            <input type="hidden" name="wholesalePriceUgx" value={variant?.wholesalePriceUgx ?? ''} />
          </>
        )}
        <div>
          <label htmlFor={f('reorder')} className="field-label">Reorder level</label>
          <input id={f('reorder')} name="reorderLevel" inputMode="numeric" defaultValue={variant?.reorderLevel ?? ''} placeholder="Store default" className="field-input" />
        </div>
        <div>
          <label htmlFor={f('sort')} className="field-label">Order on page</label>
          <input id={f('sort')} name="sortOrder" inputMode="numeric" defaultValue={variant?.sortOrder ?? 0} className="field-input" />
        </div>
        <label className="flex min-h-[44px] items-center gap-2 self-end text-[15px]">
          <input type="checkbox" name="isActive" defaultChecked={variant?.isActive ?? true} className="h-5 w-5 accent-[#3B2418]" /> Active
        </label>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Submit>{variant ? 'Save size' : 'Add size'}</Submit>
        {variant && <p className="text-sm text-muted">Stock: {variant.stockQty} — change it on the Stock page.</p>}
      </div>
    </ActionForm>
  )
}
