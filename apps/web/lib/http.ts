import { NextResponse } from 'next/server'
import { isAppError } from './errors'

export function jsonError(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status })
}

export function handleRouteError(e: unknown) {
  if (isAppError(e)) return jsonError(e.code, e.message, e.status, e.details)
  console.error(e)
  return jsonError('SERVER_ERROR', 'Something went wrong on our side. Please try again.', 500)
}

export function clientIpFrom(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local'
}
