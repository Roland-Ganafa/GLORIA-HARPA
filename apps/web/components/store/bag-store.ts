'use client'

import { useSyncExternalStore } from 'react'

/**
 * The shopping bag lives in the browser (no account needed) and survives refreshes.
 * Prices here are a display snapshot only — the server re-prices and re-checks stock at checkout.
 */
export type BagLine = {
  key: string // variantId, or variantId + gift selection for gift boxes
  variantId: string
  quantity: number
  giftSelection?: string[] // 3 mini variant ids
  giftSelectionNames?: string[]
  giftNote?: string
  snapshot: {
    productName: string
    productSlug: string
    variantLabel: string
    priceUgx: number
    kind: string
  }
}

const KEY = 'gh_bag_v1'
const MAX_QTY = 20
let lines: BagLine[] = []
let loaded = false
const listeners = new Set<() => void>()

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as BagLine[]) : []
    lines = Array.isArray(parsed) ? parsed.filter((l) => l && typeof l.variantId === 'string') : []
  } catch {
    lines = []
  }
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      loaded = false
      load()
      emit()
    }
  })
}

function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines))
  } catch {
    /* private mode or storage full: the bag still works for this visit */
  }
}

function emit() {
  listeners.forEach((l) => l())
}

function set(next: BagLine[]) {
  lines = next
  save()
  emit()
}

const EMPTY: BagLine[] = []

export const bag = {
  subscribe(cb: () => void) {
    load()
    listeners.add(cb)
    return () => listeners.delete(cb)
  },
  get(): BagLine[] {
    load()
    return lines
  },
  add(line: Omit<BagLine, 'key'>) {
    const key = line.giftSelection ? `${line.variantId}:${line.giftSelection.join(',')}:${line.giftNote ?? ''}` : line.variantId
    const existing = lines.find((l) => l.key === key)
    if (existing) {
      set(lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + line.quantity) } : l)))
    } else {
      set([...lines, { ...line, key, quantity: Math.min(MAX_QTY, line.quantity) }])
    }
  },
  setQuantity(key: string, quantity: number) {
    if (quantity <= 0) return bag.remove(key)
    set(lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l)))
  },
  updateSnapshot(key: string, snapshot: Partial<BagLine['snapshot']>) {
    set(lines.map((l) => (l.key === key ? { ...l, snapshot: { ...l.snapshot, ...snapshot } } : l)))
  },
  remove(key: string) {
    set(lines.filter((l) => l.key !== key))
  },
  clear() {
    set([])
  },
}

export function useBag(): BagLine[] {
  return useSyncExternalStore(bag.subscribe, bag.get, () => EMPTY)
}

export function useBagCount(): number {
  return useBag().reduce((n, l) => n + l.quantity, 0)
}

// ── Sales attribution (Yo Plug deep links) ──
const SRC_KEY = 'gh_src'
const SRC_TTL = 7 * 24 * 60 * 60 * 1000

export function rememberSource(source: 'yoplug') {
  try {
    window.localStorage.setItem(SRC_KEY, JSON.stringify({ source, at: Date.now() }))
  } catch {
    /* ignore */
  }
}

export function currentSource(): 'yoplug' | undefined {
  try {
    const raw = window.localStorage.getItem(SRC_KEY)
    if (!raw) return undefined
    const v = JSON.parse(raw) as { source: string; at: number }
    if (v.source === 'yoplug' && Date.now() - v.at < SRC_TTL) return 'yoplug'
  } catch {
    /* ignore */
  }
  return undefined
}
