import type { Metadata } from 'next'
import { Playfair_Display, Lora } from 'next/font/google'
import '@/styles/globals.css'

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair-display',
  weight: ['400', '500', '600', '700'],
})

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: {
    default: 'GLORIA HARPA | Premium Handbags & Oil Perfumes',
    template: '%s | GLORIA HARPA',
  },
  description:
    'Elegance, Made Personal. Discover our curated collection of premium ladies handbags and oil perfumes from Kampala, Uganda.',
  keywords: ['handbags', 'perfumes', 'luxury', 'fashion', 'Uganda', 'Kampala'],
  authors: [{ name: 'GLORIA HARPA' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://gloriaharpa.ug',
    siteName: 'GLORIA HARPA',
    images: [
      {
        url: 'https://gloriaharpa.ug/og-image.png',
        width: 1200,
        height: 630,
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="preconnect" href="https://res.cloudinary.com" />
      </head>
      <body className="text-brown-900 font-body">
        {children}
      </body>
    </html>
  )
}
