'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { ugx } from '@/lib/format'
import { IconChevronLeft, IconRefresh, IconShare } from '../ui/icons'
import { Alert, Badge, Button, ButtonLink, Eyebrow } from '../ui/primitives'
import { BottleArt } from './BottleArt'

type Option = { value: string; label: string; hint?: string }
type Question = { key: 'occasion' | 'family' | 'strength' | 'budget'; title: string; sub: string; options: Option[] }

const QUESTIONS: Question[] = [
  {
    key: 'occasion',
    title: 'Where will you wear it?',
    sub: 'Pick the moment that matters most.',
    options: [
      { value: 'WORK', label: 'Work' },
      { value: 'EVERYDAY', label: 'Every day' },
      { value: 'DATE_NIGHT', label: 'Date night' },
      { value: 'GIFT', label: 'A gift' },
    ],
  },
  {
    key: 'family',
    title: 'Which scent do you love?',
    sub: 'Go with your gut.',
    options: [
      { value: 'SWEET', label: 'Sweet', hint: 'Vanilla, candy, fruit' },
      { value: 'FRESH', label: 'Fresh', hint: 'Citrus, clean, airy' },
      { value: 'FLORAL', label: 'Floral', hint: 'Rose, flowers, soft musk' },
      { value: 'WARM_SPICY', label: 'Warm & spicy', hint: 'Oud, spice, sensual' },
    ],
  },
  {
    key: 'strength',
    title: 'How strong should it be?',
    sub: 'Close-to-skin or fill-the-room?',
    options: [
      { value: 'SOFT', label: 'Soft' },
      { value: 'BALANCED', label: 'Balanced' },
      { value: 'BOLD', label: 'Bold' },
    ],
  },
  {
    key: 'budget',
    title: 'What is your budget?',
    sub: 'Every budget gets a match.',
    options: [
      { value: 'UNDER_50K', label: 'Under UGX 50,000' },
      { value: 'FROM_70K_TO_90K', label: 'UGX 70,000–90,000' },
      { value: 'FROM_120K', label: 'UGX 120,000 and above' },
    ],
  },
]

type Match = {
  name: string
  slug: string
  collection: string
  moodLine: string | null
  description: string | null
  scentFamilyLabel: string | null
  status: string
  image: { url: string; alt: string } | null
  variant: { id: string; label: string; kind: string; sizeMl: number | null; sizeConfirmed: boolean; priceUgx: number | null }
  mini: { id: string; label: string; priceUgx: number | null } | null
  recommendsMini: boolean
  familyMatched: boolean
  inBudgetCollection: boolean
}

export function Quiz() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [match, setMatch] = useState<Match | null | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const q = QUESTIONS[step]
  const focusHeading = () => setTimeout(() => headingRef.current?.focus(), 0)

  async function choose(value: string) {
    const next = { ...answers, [q.key]: value }
    setAnswers(next)
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1)
      focusHeading()
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error?.message ?? 'Something went wrong')
      setMatch(json.match)
      focusHeading()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function restart() {
    setStep(0)
    setAnswers({})
    setMatch(undefined)
    setShareNote(null)
    focusHeading()
  }

  async function share(m: Match) {
    const url = `${window.location.origin}/quiz/match/${m.slug}`
    const text = `I'm a ${m.name} girl. Find your Gloria Harpa scent:`
    try {
      const img = await fetch(`/api/og/match/${m.slug}`)
      const blob = await img.blob()
      const file = new File([blob], `gloria-harpa-${m.slug}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, url })
        return
      }
      if (navigator.share) {
        await navigator.share({ title: 'My Gloria Harpa match', text, url })
        return
      }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setShareNote('Link copied. Paste it in your WhatsApp status or TikTok bio.')
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      setShareNote('Sharing is not available here. Copy this link: ' + url)
    }
  }

  // ── Result
  if (match !== undefined) {
    if (match === null) {
      return (
        <div className="mx-auto max-w-md">
          <Alert tone="info" title="We're still setting up the scents">
            Our scents are almost here. Join the waitlist and we&apos;ll match you at launch.
          </Alert>
          <div className="mt-4 flex gap-3">
            <ButtonLink href="/waitlist">Join the waitlist</ButtonLink>
            <Button variant="secondary" onClick={restart}>Retake quiz</Button>
          </div>
        </div>
      )
    }
    const price = match.variant.priceUgx
    return (
      <div className="mx-auto max-w-md">
        <Eyebrow>Find my scent</Eyebrow>
        <article className="mt-3 overflow-hidden rounded-card border border-line bg-blush shadow-soft" aria-labelledby="match-title">
          <div className="relative flex aspect-[4/3] items-center justify-center">
            {match.image ? (
              <Image src={match.image.url} alt={match.image.alt || match.name} fill sizes="448px" className="object-cover" />
            ) : (
              <BottleArt label={match.name} size="lg" tilt />
            )}
          </div>
          <div className="bg-paper p-6">
            <Badge tone="rose">Your match</Badge>
            <h1 id="match-title" ref={headingRef} tabIndex={-1} className="mt-3 text-[38px] outline-none">
              You&apos;re a {match.name} girl
            </h1>
            {(match.description || match.moodLine) && (
              <p className="mt-2 text-[16px]">{match.description ?? match.moodLine}</p>
            )}
            <p className="mt-3 text-[15px] text-muted">
              {[match.scentFamilyLabel, match.collection].filter(Boolean).join(' · ')}
              {price !== null && <> · {match.recommendsMini ? '' : 'from '}{ugx(price)}</>}
            </p>
            <p className="mt-1 text-sm text-muted">
              Size: {match.variant.label}
              {match.variant.kind === 'FULL' && !(match.variant.sizeMl && match.variant.sizeConfirmed) ? ' (size to be confirmed)' : ''}
              {match.variant.sizeMl && match.variant.sizeConfirmed ? ` · ${match.variant.sizeMl} ml` : ''}
            </p>
            {!match.familyMatched && (
              <p className="mt-3 text-sm text-muted">We&apos;re still adding scents for that family — this is our closest pick.</p>
            )}
            {match.status === 'COMING_SOON' && <p className="mt-3 text-sm font-semibold">Coming soon — join the waitlist to be first.</p>}

            <div className="mt-5 flex flex-col gap-3">
              <ButtonLink href={`/products/${match.slug}?size=${match.variant.id}`}>
                {match.recommendsMini ? `See the ${match.name} mini` : `See ${match.name}`}
              </ButtonLink>
              {match.mini && match.mini.priceUgx !== null && (
                <ButtonLink href={`/products/${match.slug}?size=${match.mini.id}`} variant="secondary">
                  Try the 15 ml mini · {ugx(match.mini.priceUgx)}
                </ButtonLink>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Button variant="blush" className="whitespace-nowrap !px-3 !text-sm" onClick={() => share(match)}>
                <IconShare size={18} /> Share my match
              </Button>
              <Button variant="ghost" className="whitespace-nowrap !px-3 !text-sm" onClick={restart}>
                <IconRefresh size={18} /> Retake quiz
              </Button>
            </div>
            {shareNote && <p role="status" className="mt-3 text-sm text-muted">{shareNote}</p>}
          </div>
        </article>
      </div>
    )
  }

  // ── Questions
  return (
    <div className="mx-auto max-w-md">
      <div className="flex items-center justify-between">
        <Eyebrow>Find my scent</Eyebrow>
        <p className="text-sm font-semibold text-muted">
          Question {step + 1} of {QUESTIONS.length}
        </p>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
        {QUESTIONS.map((_, i) => (
          <span key={i} className={`h-1.5 rounded-full ${i <= step ? 'bg-mocha' : 'bg-line'}`} />
        ))}
      </div>

      {step > 0 && (
        <button
          type="button"
          onClick={() => {
            setStep(step - 1)
            focusHeading()
          }}
          className="mt-4 inline-flex h-11 items-center gap-1 text-sm font-semibold"
        >
          <IconChevronLeft size={18} /> Back
        </button>
      )}

      <fieldset className={step > 0 ? 'mt-2' : 'mt-6'} disabled={loading}>
        <legend className="w-full">
          <h1 ref={headingRef} tabIndex={-1} className="text-[36px] outline-none">
            {q.title}
          </h1>
          <p className="mt-1 text-[15px] text-muted">{q.sub}</p>
        </legend>
        <div className="mt-5 grid gap-3">
          {q.options.map((o) => {
            const picked = answers[q.key] === o.value
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => choose(o.value)}
                aria-pressed={picked}
                className={`flex min-h-[64px] flex-col justify-center rounded-2xl border px-5 py-3 text-left transition-colors ${
                  picked ? 'border-mocha bg-softblush ring-1 ring-mocha' : 'border-line bg-paper hover:border-mocha'
                }`}
              >
                <span className="text-[17px] font-semibold">{o.label}</span>
                {o.hint && <span className="text-sm text-muted">{o.hint}</span>}
              </button>
            )
          })}
        </div>
      </fieldset>
      {loading && <p role="status" className="mt-4 text-sm text-muted">Finding your match…</p>}
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      <p className="mt-6 text-[13px] text-muted">
        Your answers are saved anonymously to help us learn what customers love. We don&apos;t ask for your name or number.{' '}
        <Link href="/info/faq" className="underline">Learn more</Link>
      </p>
    </div>
  )
}
