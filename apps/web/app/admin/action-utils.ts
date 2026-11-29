import { headers } from 'next/headers'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'
import { isAppError } from '@/lib/errors'
import { requireAdmin, type AdminUser } from '@/lib/auth/guard'
import type { Permission } from '@/lib/auth/permissions'

export type ActionState = { ok?: boolean; error?: string; message?: string; secret?: string; at?: number }

export function ip() {
  const h = headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

/** Wraps an admin server action: checks the permission, turns errors into friendly messages. */
export function adminAction(
  permission: Permission,
  fn: (user: AdminUser, fd: FormData) => Promise<ActionState | void>,
) {
  return async (_prev: ActionState, fd: FormData): Promise<ActionState> => {
    try {
      const user = await requireAdmin(permission)
      const r = await fn(user, fd)
      return { ok: true, ...(r ?? {}), at: Date.now() }
    } catch (e) {
      if (isAppError(e)) return { ok: false, error: e.message, at: Date.now() }
      if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? 'Please check the form.', at: Date.now() }
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        return { ok: false, error: 'That value is already used (it must be unique).', at: Date.now() }
      }
      if (e instanceof Error && /redirect/i.test(e.message)) throw e
      console.error(e)
      return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong.', at: Date.now() }
    }
  }
}

export const str = (fd: FormData, k: string) => {
  const v = fd.get(k)
  return typeof v === 'string' ? v.trim() : ''
}
export const optStr = (fd: FormData, k: string) => str(fd, k) || null
export const bool = (fd: FormData, k: string) => fd.get(k) === 'on' || fd.get(k) === 'true'
export const int = (fd: FormData, k: string, fallback = 0) => {
  const s = str(fd, k)
  if (s === '') return fallback
  const n = Number(s)
  if (!Number.isInteger(n)) throw new Error(`${k} must be a whole number`)
  return n
}
