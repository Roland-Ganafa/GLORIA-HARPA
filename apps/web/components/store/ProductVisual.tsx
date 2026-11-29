import Image from 'next/image'
import { BottleArt } from './BottleArt'

export const VISUAL_TONES = ['bg-mocha', 'bg-blush', 'bg-softblush', 'bg-[#EFE3D6]'] as const

export function toneFor(index: number) {
  return VISUAL_TONES[index % VISUAL_TONES.length]
}

/** A product's first real photo, or the bottle illustration while photos are pending. */
export function ProductVisual({
  name,
  image,
  tone,
  size = 'md',
  priority = false,
  sizes = '(min-width: 768px) 25vw, 50vw',
}: {
  name: string
  image?: { url: string; alt: string; isPlaceholder: boolean } | null
  tone: string
  size?: 'sm' | 'md' | 'lg'
  priority?: boolean
  sizes?: string
}) {
  if (image && !image.isPlaceholder) {
    return (
      <div className={`relative h-full w-full ${tone}`}>
        <Image src={image.url} alt={image.alt || name} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    )
  }
  return (
    <div className={`flex h-full w-full items-center justify-center ${tone}`}>
      <BottleArt label={name} tone={tone === 'bg-mocha' ? 'light' : 'light'} size={size} tilt />
    </div>
  )
}
