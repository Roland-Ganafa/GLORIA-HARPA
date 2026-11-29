/* Gloria Harpa service worker.
 * - Static assets: cache-first.
 * - Store pages: network-first, falling back to the last cached copy, then /offline.
 * - Never caches or replays API calls, checkout, tracking, admin or reseller pages,
 *   so offline mode can never fake an order, a payment or a stock change.
 */
const VERSION = 'gh-v1'
const STATIC = `${VERSION}-static`
const PAGES = `${VERSION}-pages`
const NEVER = [/^\/api\//, /^\/admin/, /^\/checkout/, /^\/track\//, /^\/resellers/, /^\/bag/]
const MAX_PAGES = 25

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.addAll(['/offline'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i])
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (NEVER.some((r) => r.test(url.pathname))) return

  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/_next/image')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(STATIC).then((c) => c.put(req, res.clone()))
            return res
          }),
      ),
    )
    return
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(PAGES).then((c) => c.put(req, copy)).then(() => trim(PAGES, MAX_PAGES))
          }
          return res
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('/offline'))),
    )
  }
})
