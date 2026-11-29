export const PRODUCTION_URL = 'https://gloriaharpa.store'

/** Public site URL for links sent to customers (tracking, WhatsApp, Yo Plug). Never falls back to localhost in production. */
export function appUrl(): string {
  const fallback = process.env.NODE_ENV === 'production' ? PRODUCTION_URL : 'http://localhost:3000'
  return (process.env.APP_URL || fallback).replace(/\/$/, '')
}
