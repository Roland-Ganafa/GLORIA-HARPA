import Link from 'next/link'
import { Wordmark } from '@/components/ui/primitives'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Wordmark />
      <h1 className="mt-6 text-[40px]">We can&apos;t find that page</h1>
      <p className="mt-2 text-[16px] text-muted">It may have moved, or the link is not quite right.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-mocha px-6 font-semibold text-cream">
        Back to the shop
      </Link>
    </div>
  )
}
