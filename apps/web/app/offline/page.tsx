import { Wordmark } from '@/components/ui/primitives'

export const metadata = { title: "You're offline" }

/** Served by the service worker when there's no connection and the page isn't cached. */
export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Wordmark />
      <h1 className="mt-6 text-[36px]">You&apos;re offline</h1>
      <p className="mt-2 max-w-sm text-[16px] text-muted">
        Pages you visited recently still work. Checkout, payments and order tracking need a connection — nothing is
        placed or paid while you&apos;re offline.
      </p>
      <a href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-mocha px-6 font-semibold text-cream">
        Try again
      </a>
    </div>
  )
}
