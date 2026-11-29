import { SignJWT, jwtVerify } from 'jose'

export const ADMIN_COOKIE = 'gh_admin'
export const RESELLER_COOKIE = 'gh_reseller'
const ADMIN_TTL_SECONDS = 60 * 60 * 10 // 10 hours
const RESELLER_TTL_SECONDS = 60 * 60 * 24 * 14 // 14 days

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET
  if (!s || s.length < 32) {
    throw new Error('AUTH_SECRET must be set to at least 32 characters.')
  }
  return new TextEncoder().encode(s)
}

export type SessionPayload = { sub: string; kind: 'admin' | 'reseller'; v: number }

export async function signSession(payload: SessionPayload): Promise<{ token: string; maxAge: number }> {
  const maxAge = payload.kind === 'admin' ? ADMIN_TTL_SECONDS : RESELLER_TTL_SECONDS
  const token = await new SignJWT({ kind: payload.kind, v: payload.v })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .setAudience('gloria-harpa')
    .sign(secret())
  return { token, maxAge }
}

export async function verifySession(
  token: string | undefined,
  kind: SessionPayload['kind'],
): Promise<SessionPayload | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: 'gloria-harpa', algorithms: ['HS256'] })
    if (payload.kind !== kind || typeof payload.sub !== 'string') return null
    return { sub: payload.sub, kind, v: Number(payload.v ?? 0) }
  } catch {
    return null
  }
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  }
}
