'use client'

import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { rememberSource } from './bag-store'

/** Remembers Yo Plug deep links for attribution, and registers the service worker (PWA). */
export function ClientBoot() {
  const params = useSearchParams()
  useEffect(() => {
    const ref = (params.get('ref') || params.get('utm_source') || '').toLowerCase()
    if (ref === 'yoplug' || ref === 'yo-plug') rememberSource('yoplug')
  }, [params])

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])
  return null
}
