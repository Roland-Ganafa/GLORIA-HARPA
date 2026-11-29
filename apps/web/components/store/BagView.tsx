'use client'

import Link from 'next/link'
import { ugx, ugxSpoken } from '@/lib/format'
import { IconMinus, IconPlus, IconTrash } from '../ui/icons'
import { Alert, ButtonLink, EmptyState, buttonClass } from '../ui/primitives'
import { BottleArt } from './BottleArt'
import { bag } from './bag-store'
import { useValidatedBag } from './useValidatedBag'

export function BagView() {
  const { lines, subtotal, count, ready, offline, hasProblems } = useValidatedBag()

  if (ready && !lines.length) {
    return (
      <EmptyState
        title="Your bag is empty"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href="/quiz">Find my scent</ButtonLink>
            <ButtonLink href="/shop" variant="secondary">Shop all</ButtonLink>
          </div>
        }
      >
        Not sure where to start? Take the quiz, or start mini.
      </EmptyState>
    )
  }

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_340px]">
      <section aria-label="Items in your bag">
        {offline && <Alert tone="warning" className="mb-4">You seem to be offline. We&apos;ll re-check prices and stock when you&apos;re back.</Alert>}
        <ul className="divide-y divide-line">
          {lines.map((l) => (
            <li key={l.key} className="flex gap-4 py-4">
              <Link href={`/products/${l.snapshot.productSlug}`} className="flex h-24 w-20 shrink-0 items-center justify-center rounded-2xl bg-softblush" aria-label={`View ${l.snapshot.productName}`}>
                <BottleArt size="sm" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link href={l.snapshot.kind === 'GIFT_BOX' ? '/gifts' : `/products/${l.snapshot.productSlug}`} className="font-serif text-[20px] font-bold leading-tight hover:underline">
                      {l.snapshot.productName}
                    </Link>
                    <p className="text-sm text-muted">{l.snapshot.variantLabel}</p>
                    {l.giftSelectionNames && <p className="text-sm text-muted">Minis: {l.giftSelectionNames.join(', ')}</p>}
                    {l.giftNote && <p className="text-sm italic text-muted">“{l.giftNote}”</p>}
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="block font-semibold">{ugx(l.snapshot.priceUgx * l.quantity)}</span>
                    {l.quantity > 1 && <span className="block text-[13px] text-muted">{ugx(l.snapshot.priceUgx)} each</span>}
                  </p>
                </div>
                {l.problem && <p className="mt-1 text-sm font-semibold text-danger">{l.problem}</p>}
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-line bg-paper" role="group" aria-label={`Quantity of ${l.snapshot.productName}`}>
                    <button
                      type="button"
                      onClick={() => bag.setQuantity(l.key, l.quantity - 1)}
                      className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush"
                      aria-label={`Remove one ${l.snapshot.productName}`}
                    >
                      <IconMinus size={18} />
                    </button>
                    <span className="w-8 text-center font-semibold" aria-live="polite" aria-label={`Quantity ${l.quantity}`}>
                      {l.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => bag.setQuantity(l.key, l.quantity + 1)}
                      disabled={!!l.live && l.quantity >= l.live.stockQty}
                      className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-softblush disabled:opacity-40"
                      aria-label={`Add one more ${l.snapshot.productName}`}
                    >
                      <IconPlus size={18} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => bag.remove(l.key)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-softblush"
                    aria-label={`Remove ${l.snapshot.productName} from bag`}
                  >
                    <IconTrash size={18} /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="md:sticky md:top-24 md:self-start">
        <div className="card p-5">
          <dl className="flex justify-between text-[16px]">
            <dt>Subtotal ({count} item{count === 1 ? '' : 's'})</dt>
            <dd className="font-bold" aria-label={ugxSpoken(subtotal)}>{ugx(subtotal)}</dd>
          </dl>
          <p className="mt-1 text-sm text-muted">Delivery fee shown at checkout, before you pay.</p>
          {hasProblems && <Alert tone="error" className="mt-3">Fix the items marked above to continue.</Alert>}
          <Link
            href="/checkout"
            aria-disabled={hasProblems || !ready}
            onClick={(e) => (hasProblems || !ready) && e.preventDefault()}
            className={buttonClass('primary', 'lg', 'mt-4 w-full')}
          >
            Checkout
          </Link>
          <Link href="/shop" className={buttonClass('ghost', 'md', 'mt-2 w-full')}>
            Continue shopping
          </Link>
          <p className="mt-2 text-center text-[13px] text-muted">No account needed.</p>
        </div>
      </aside>
    </div>
  )
}
