import Link from 'next/link'
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'blush' | 'ghost' | 'danger' | 'on-dark'
type Size = 'md' | 'sm' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-mocha text-cream hover:bg-[#2c1a11] active:bg-[#24150d] shadow-soft',
  secondary: 'border border-mocha bg-paper text-mocha hover:bg-softblush',
  blush: 'bg-blush text-mocha hover:bg-[#efb7bf]',
  ghost: 'text-mocha hover:bg-softblush',
  danger: 'border border-danger bg-paper text-danger hover:bg-[#fbe9e9]',
  'on-dark': 'bg-blush text-mocha hover:bg-[#efb7bf] on-dark',
}
const sizes: Record<Size, string> = {
  sm: 'h-11 px-4 text-sm',
  md: 'h-12 px-6 text-[15px]',
  lg: 'h-14 px-7 text-base',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return [
    'inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    variants[variant],
    sizes[size],
    extra,
  ].join(' ')
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...rest} />
}

export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  external,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; variant?: Variant; size?: Size; external?: boolean }) {
  if (external) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass(variant, size, className)} {...rest} />
  }
  return <Link href={href} className={buttonClass(variant, size, className)} {...rest} />
}

export function Badge({ children, tone = 'dark', className = '' }: { children: ReactNode; tone?: 'dark' | 'blush' | 'outline' | 'rose'; className?: string }) {
  const tones = {
    dark: 'bg-mocha text-cream',
    blush: 'bg-blush text-mocha',
    outline: 'border border-line bg-paper text-mocha',
    rose: 'bg-softblush text-rose',
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full bg-softblush px-3 py-1 text-[13px] font-medium text-mocha">{children}</span>
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`eyebrow ${className}`}>{children}</p>
}

export function SectionHeading({
  title,
  eyebrow,
  action,
  id,
}: {
  title: string
  eyebrow?: string
  action?: ReactNode
  id?: string
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <Eyebrow className="mb-1">{eyebrow}</Eyebrow>}
        <h2 id={id} className="text-[28px] sm:text-[32px]">
          {title}
        </h2>
      </div>
      {action}
    </div>
  )
}

export function Alert({
  tone = 'info',
  title,
  children,
  className = '',
}: {
  tone?: 'info' | 'success' | 'warning' | 'error'
  title?: string
  children?: ReactNode
  className?: string
}) {
  const tones = {
    info: 'border-line bg-softblush text-mocha',
    success: 'border-[#b9d3bf] bg-[#eef6ef] text-ok',
    warning: 'border-[#e8cf9f] bg-[#fdf4e3] text-warn',
    error: 'border-[#e6b4b4] bg-[#fbecec] text-danger',
  }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm ${tones[tone]} ${className}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
    </div>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <p className="font-serif text-2xl font-bold">{title}</p>
      {children && <div className="mt-2 max-w-sm text-[15px] text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Wordmark({ className = '', small = false }: { className?: string; small?: boolean }) {
  return (
    <span
      className={`font-serif font-semibold uppercase text-gold ${small ? 'text-base tracking-[0.28em]' : 'text-lg tracking-[0.32em]'} ${className}`}
    >
      Gloria Harpa
    </span>
  )
}
