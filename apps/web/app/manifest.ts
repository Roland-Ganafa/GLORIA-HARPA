import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Gloria Harpa',
    short_name: 'Gloria Harpa',
    description: 'Smell like a million. Pay smart.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FBF4EC',
    theme_color: '#FBF4EC',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
