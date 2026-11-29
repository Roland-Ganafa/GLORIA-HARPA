import Image from 'next/image'

/** Yo Plug marketplace logo (supplied by the owner). Source file: public/brand/yoplug.webp (471×144, transparent). */
export function YoPlugLogo({ height = 28, className = '' }: { height?: number; className?: string }) {
  return (
    <Image
      src="/brand/yoplug.webp"
      alt="Yo Plug"
      width={Math.round((height * 471) / 144)}
      height={height}
      className={`inline-block h-auto ${className}`}
      style={{ height, width: 'auto' }}
    />
  )
}
