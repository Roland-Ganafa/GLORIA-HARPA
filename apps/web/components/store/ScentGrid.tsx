'use client'

import { useState, type ReactNode } from 'react'

export type VibeChip = 'all' | 'sweet' | 'fresh' | 'sensual'
const CHIPS: { key: VibeChip; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'sweet', label: 'Sweet' },
  { key: 'fresh', label: 'Fresh' },
  { key: 'sensual', label: 'Sensual' },
]

/** "Meet the scents": filter by vibe (sweet, fresh, sensual), not by jargon. Cards are server-rendered. */
export function ScentGrid({ items }: { items: { id: string; vibes: VibeChip[]; node: ReactNode }[] }) {
  const [vibe, setVibe] = useState<VibeChip>('all')
  const shown = items.filter((i) => vibe === 'all' || i.vibes.includes(vibe))
  return (
    <div>
      <div role="group" aria-label="Filter scents by vibe" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4">
        {CHIPS.map((c) => (
          <button
            key={c.key}
            type="button"
            aria-pressed={vibe === c.key}
            onClick={() => setVibe(c.key)}
            className={`h-11 shrink-0 rounded-full border px-5 text-[15px] font-medium transition-colors ${
              vibe === c.key ? 'border-mocha bg-mocha text-cream' : 'border-line bg-softblush text-mocha hover:border-mocha'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} scent{shown.length === 1 ? '' : 's'} shown
      </p>
      {shown.length ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-4">
          {shown.map((i) => (
            <li key={i.id}>{i.node}</li>
          ))}
        </ul>
      ) : (
        <p className="card px-5 py-8 text-center text-muted">
          No {vibe} scents yet. Try another vibe, or take the scent quiz.
        </p>
      )}
    </div>
  )
}
