'use client'

import { useState } from 'react'
import type { Product } from '@prisma/client'
import type { ActionState } from '@/app/admin/action-utils'
import { ActionForm, Submit } from './ActionForm'

const FAMILIES = [
  ['SWEET', 'Sweet'],
  ['FRESH', 'Fresh'],
  ['FLORAL', 'Floral'],
  ['WARM_SPICY', 'Warm & spicy'],
] as const

function Text({ name, label, defaultValue, hint, required, maxLength = 200, textarea }: { name: string; label: string; defaultValue?: string | number | null; hint?: string; required?: boolean; maxLength?: number; textarea?: boolean }) {
  return (
    <div>
      <label htmlFor={`p-${name}`} className="field-label">
        {label} {!required && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {textarea ? (
        <textarea id={`p-${name}`} name={name} defaultValue={defaultValue ?? ''} maxLength={maxLength} className="field-input" aria-describedby={hint ? `p-${name}-h` : undefined} />
      ) : (
        <input id={`p-${name}`} name={name} defaultValue={defaultValue ?? ''} required={required} maxLength={maxLength} className="field-input" aria-describedby={hint ? `p-${name}-h` : undefined} />
      )}
      {hint && <p id={`p-${name}-h`} className="field-hint">{hint}</p>}
    </div>
  )
}

export function ProductForm({
  action,
  product,
  collections,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>
  product?: Product
  collections: { id: string; name: string }[]
}) {
  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(!!product)
  const autoSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  return (
    <ActionForm action={action} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-sans text-[16px] font-bold sm:col-span-2">Identity</h2>
        <div>
          <label htmlFor="p-name" className="field-label">Name</label>
          <input
            id="p-name"
            name="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!slugTouched) setSlug(autoSlug(e.target.value))
            }}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="p-slug" className="field-label">Web address (slug)</label>
          <input id="p-slug" name="slug" required maxLength={80} value={slug} onChange={(e) => { setSlugTouched(true); setSlug(e.target.value) }} className="field-input" aria-describedby="p-slug-h" />
          <p id="p-slug-h" className="field-hint">gloriaharpa.store/products/{slug || '…'}</p>
        </div>
        <div>
          <label htmlFor="p-collection" className="field-label">Collection</label>
          <select id="p-collection" name="collectionId" defaultValue={product?.collectionId} className="field-input">
            {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="p-status" className="field-label">Status</label>
          <select id="p-status" name="status" defaultValue={product?.status ?? 'DRAFT'} className="field-input" aria-describedby="p-status-h">
            <option value="DRAFT">Draft — hidden</option>
            <option value="COMING_SOON">Coming soon — visible, can&apos;t buy</option>
            <option value="LIVE">Live — can be bought</option>
          </select>
          <p id="p-status-h" className="field-hint">Live needs at least one priced size.</p>
        </div>
        <Text name="badge" label="Badge" defaultValue={product?.badge} hint='e.g. "Boss pick"' maxLength={24} />
        <Text name="sortOrder" label="Sort order" defaultValue={product?.sortOrder ?? 0} maxLength={4} />
        <label className="flex min-h-[44px] items-center gap-3 text-[15px]">
          <input type="checkbox" name="featured" defaultChecked={product?.featured} className="h-5 w-5 accent-[#3B2418]" /> Featured (shown first)
        </label>
        <label className="flex min-h-[44px] items-center gap-3 text-[15px]">
          <input type="checkbox" name="yoPlugListed" defaultChecked={product?.yoPlugListed ?? true} className="h-5 w-5 accent-[#3B2418]" /> List on Yo Plug
        </label>
      </section>

      <section className="card grid gap-4 p-5">
        <h2 className="font-sans text-[16px] font-bold">Mood and description</h2>
        <Text name="moodLine" label="Mood line" defaultValue={product?.moodLine} hint="How it makes you feel, in one line. Shown in italics." maxLength={160} />
        <Text name="description" label="Description" defaultValue={product?.description} hint="Shown on the quiz result. Mood first, notes second." textarea maxLength={600} />
        <Text name="madeFor" label="Made for" defaultValue={product?.madeFor} maxLength={200} />
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="font-sans text-[16px] font-bold sm:col-span-2">How it smells</h2>
        <div>
          <label htmlFor="p-family" className="field-label">Scent family</label>
          <select id="p-family" name="scentFamily" defaultValue={product?.scentFamily ?? ''} className="field-input">
            <option value="">Not set</option>
            {FAMILIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <Text name="scentFamilyLabel" label="Scent family label" defaultValue={product?.scentFamilyLabel} hint='e.g. "Floral + musk"' maxLength={40} />
        <div>
          <label htmlFor="p-strength" className="field-label">Strength</label>
          <select id="p-strength" name="strength" defaultValue={product?.strength ?? ''} className="field-input">
            <option value="">To be confirmed</option>
            <option value="SOFT">Soft</option>
            <option value="BALANCED">Balanced</option>
            <option value="BOLD">Bold</option>
          </select>
        </div>
        <fieldset>
          <legend className="field-label">Quiz matches</legend>
          <p className="field-hint mb-2 mt-0">Which quiz answers should recommend this scent?</p>
          <div className="grid grid-cols-2 gap-1">
            {FAMILIES.map(([v, l]) => (
              <label key={v} className="flex min-h-[44px] items-center gap-2 text-[15px]">
                <input type="checkbox" name="quizFamilies" value={v} defaultChecked={product?.quizFamilies.includes(v)} className="h-5 w-5 accent-[#3B2418]" /> {l}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="sm:col-span-2">
          <Text name="notes" label="Full fragrance notes" defaultValue={product?.notes} hint="Only fill this after sample testing." textarea maxLength={500} />
          <label className="mt-2 flex min-h-[44px] items-center gap-3 text-[15px]">
            <input type="checkbox" name="notesConfirmed" defaultChecked={product?.notesConfirmed} className="h-5 w-5 accent-[#3B2418]" /> Notes are confirmed — show them to customers
          </label>
        </div>
        <Text name="occasionTags" label="Occasion tags" defaultValue={product?.occasionTags.join(', ')} hint="Comma separated, e.g. Work, Events" />
        <Text name="vibeTags" label="Vibe tags" defaultValue={product?.vibeTags.join(', ')} hint='Used by the home filters (sweet, fresh, sensual) and Yo Plug, e.g. "sweet, bold, date night"' />
      </section>

      <section className="card grid gap-4 p-5">
        <h2 className="font-sans text-[16px] font-bold">Spray video</h2>
        <p className="text-sm text-muted">Optional, about 10 seconds. It only loads when a customer taps play. Add captions (WebVTT) so everyone can follow.</p>
        <Text name="videoUrl" label="Video link (https)" defaultValue={product?.videoUrl} maxLength={500} />
        <Text name="videoCaptionsUrl" label="Captions file link (.vtt)" defaultValue={product?.videoCaptionsUrl} maxLength={500} />
        <Text name="videoPosterUrl" label="Poster image link" defaultValue={product?.videoPosterUrl} maxLength={500} />
      </section>

      <Submit size="md">{product ? 'Save product' : 'Create product'}</Submit>
    </ActionForm>
  )
}
