import type { ReactNode } from 'react'
import type { OrderStatus, PaymentStatus, ProductStatus } from '@prisma/client'
import { orderStatusLabel, paymentStatusLabel, productStatusLabel } from '@/lib/labels'

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[34px] md:text-[40px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, children, actions, className = '' }: { title?: string; children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="font-sans text-[16px] font-bold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-rose">{label}</p>
      <p className="mt-1 text-[22px] font-bold leading-tight sm:text-[26px]">{value}</p>
      {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
    </div>
  )
}

/** Status shown with text plus a shape marker — never colour alone. */
function Pill({ children, tone }: { children: ReactNode; tone: 'neutral' | 'good' | 'warn' | 'bad' | 'dark' }) {
  const tones = {
    neutral: 'border-line bg-paper text-mocha',
    good: 'border-[#b9d3bf] bg-[#eef6ef] text-ok',
    warn: 'border-[#e8cf9f] bg-[#fdf4e3] text-warn',
    bad: 'border-[#e6b4b4] bg-[#fbecec] text-danger',
    dark: 'border-mocha bg-mocha text-cream',
  }
  const marks = { neutral: '○', good: '✓', warn: '!', bad: '✕', dark: '●' }
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${tones[tone]}`}>
      <span aria-hidden="true">{marks[tone]}</span>
      {children}
    </span>
  )
}

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const tone = ({ PENDING: 'warn', CONFIRMED: 'neutral', PACKED: 'neutral', ON_THE_WAY: 'dark', DELIVERED: 'good', CANCELLED: 'bad' } as const)[status]
  return <Pill tone={tone}>{orderStatusLabel[status]}</Pill>
}

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const tone = ({ UNPAID: 'neutral', PENDING: 'warn', PAID: 'good', FAILED: 'bad', REFUNDED: 'neutral' } as const)[status]
  return <Pill tone={tone}>{paymentStatusLabel[status]}</Pill>
}

export function ProductStatusPill({ status }: { status: ProductStatus }) {
  const tone = ({ DRAFT: 'neutral', COMING_SOON: 'warn', LIVE: 'good' } as const)[status]
  return <Pill tone={tone}>{productStatusLabel[status]}</Pill>
}

export function GenericPill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'dark' }) {
  return <Pill tone={tone}>{children}</Pill>
}

export function Table({ children, caption }: { children: ReactNode; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-card border border-line bg-paper">
      <table className="w-full min-w-[640px] text-left text-[14px]">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}

export const th = 'px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.1em] text-muted bg-softblush/60'
export const td = 'px-4 py-3 align-top'

export function Unavailable({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[14px] text-muted">{children}</p>
}
