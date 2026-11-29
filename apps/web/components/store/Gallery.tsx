'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { IconPlay } from '../ui/icons'
import { Badge } from '../ui/primitives'
import { BottleArt } from './BottleArt'
import { MonogramArt } from './MonogramArt'

type Img = { url: string; alt: string; isPlaceholder: boolean }

/** Swipeable photos plus an optional short spray video that only loads when tapped. */
export function Gallery({
  name,
  images,
  video,
  badge,
  scent = true,
}: {
  name: string
  scent?: boolean
  images: Img[]
  video: { url: string; captionsUrl: string | null; posterUrl: string | null } | null
  badge: string | null
}) {
  const real = images.filter((i) => !i.isPlaceholder)
  const slides: ({ type: 'image'; img: Img } | { type: 'art' } | { type: 'video' })[] = [
    ...(real.length ? real.map((img) => ({ type: 'image' as const, img })) : [{ type: 'art' as const }]),
    ...(video ? [{ type: 'video' as const }] : []),
  ]
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const track = useRef<HTMLDivElement>(null)

  const onScroll = () => {
    const el = track.current
    if (!el) return
    setActive(Math.round(el.scrollLeft / el.clientWidth))
  }
  const goTo = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })

  return (
    <div className="relative">
      <div
        ref={track}
        onScroll={onScroll}
        className="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto bg-blush md:rounded-card"
        aria-roledescription="carousel"
        aria-label={`${name} photos`}
      >
        {slides.map((s, i) => (
          <div
            key={i}
            className="relative flex w-full shrink-0 snap-center items-center justify-center"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
          >
            {s.type === 'image' && (
              <Image
                src={s.img.url}
                alt={s.img.alt || name}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                priority={i === 0}
                className="object-cover"
              />
            )}
            {s.type === 'art' && (
              <div className="flex flex-col items-center gap-3">
                {scent ? <BottleArt label={name} size="lg" tilt /> : <MonogramArt label={name} size="lg" />}
                <span className="rounded-full bg-paper/80 px-3 py-1 text-[12px] font-medium text-mocha">
                  Illustration · product photos coming soon
                </span>
              </div>
            )}
            {s.type === 'video' && video && (
              <div className="absolute inset-0 bg-mocha">
                {playing ? (
                  <video controls autoPlay playsInline preload="none" poster={video.posterUrl ?? undefined} className="h-full w-full object-cover">
                    <source src={video.url} />
                    {video.captionsUrl && <track kind="captions" src={video.captionsUrl} srcLang="en" label="English" default />}
                  </video>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlaying(true)}
                    className="on-dark flex h-full w-full flex-col items-center justify-center gap-3 text-cream"
                    aria-label={`Play the ${name} spray video`}
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-blush text-mocha">
                      <IconPlay size={28} />
                    </span>
                    <span className="text-sm font-semibold">Watch the spray video</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {badge && (
        <div className="pointer-events-none absolute left-4 top-4">
          <Badge>{badge}</Badge>
        </div>
      )}
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show slide ${i + 1}`}
              aria-current={active === i}
              className="flex h-11 w-8 items-center justify-center"
            >
              <span className={`block h-1.5 rounded-full transition-all ${active === i ? 'w-5 bg-mocha' : 'w-1.5 bg-mocha/40'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
