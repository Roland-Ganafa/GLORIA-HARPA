import { NextResponse, type NextRequest } from 'next/server'

/**
 * CSRF protection for JSON API routes: state-changing requests must come from our own origin.
 * (Server actions get Next.js's built-in origin check; payment webhooks are exempt and verified
 * by signature + provider re-verification instead.)
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return NextResponse.next()
  if (pathname.startsWith('/api/payments/webhook/')) return NextResponse.next()

  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !host) return bad()
  try {
    if (new URL(origin).host !== host) return bad()
  } catch {
    return bad()
  }
  return NextResponse.next()
}

function bad() {
  return NextResponse.json({ error: { code: 'BAD_ORIGIN', message: 'Request blocked.' } }, { status: 403 })
}

export const config = { matcher: ['/api/:path*'] }
