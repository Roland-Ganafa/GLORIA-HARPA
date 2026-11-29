import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

// Self-hosted (SIL Open Font License, see app/fonts) — no third-party font requests, works offline in the PWA.
const serif = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
  ],
  variable: '--font-serif',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
})
const sans = localFont({
  src: [
    { path: './fonts/dm-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/dm-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/dm-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/dm-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-sans',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'https://gloriaharpa.store'),
  title: { default: 'Gloria Harpa — Smell like a million. Pay smart.', template: '%s · Gloria Harpa' },
  description: 'Premium-feeling scents for every budget, delivered across Kampala. Pay with MTN MoMo, Airtel Money or cash on delivery.',
  applicationName: 'Gloria Harpa',
  icons: { icon: '/icons/icon.svg', apple: '/icons/icon-192.png' },
  openGraph: { type: 'website', siteName: 'Gloria Harpa', locale: 'en_UG' },
  appleWebApp: { capable: true, title: 'Gloria Harpa', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: '#FBF4EC',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-UG" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  )
}
