import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { User, WholesaleAccount } from '@prisma/client'
import { db } from '../db'
import { ADMIN_COOKIE, RESELLER_COOKIE, verifySession } from './session'
import { can, type Permission } from './permissions'
import { AppError } from '../errors'

export type AdminUser = Pick<User, 'id' | 'email' | 'name' | 'role'>

export async function getAdminUser(): Promise<AdminUser | null> {
  const session = await verifySession(cookies().get(ADMIN_COOKIE)?.value, 'admin')
  if (!session) return null
  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, role: true, isActive: true, sessionVersion: true },
  })
  if (!user || !user.isActive || user.sessionVersion !== session.v) return null
  return { id: user.id, email: user.email, name: user.name, role: user.role }
}

/** For admin pages: redirects to sign-in, or to the dashboard if the role lacks the permission. */
export async function requireAdminPage(permission?: Permission): Promise<AdminUser> {
  const user = await getAdminUser()
  if (!user) redirect('/admin/login')
  if (permission && !can(user.role, permission)) redirect('/admin?denied=1')
  return user
}

/** For server actions and API routes: throws instead of redirecting. */
export async function requireAdmin(permission?: Permission): Promise<AdminUser> {
  const user = await getAdminUser()
  if (!user) throw new AppError('UNAUTHENTICATED', 'Please sign in again.', 401)
  if (permission && !can(user.role, permission)) {
    throw new AppError('FORBIDDEN', "You don't have permission to do that.", 403)
  }
  return user
}

export async function getReseller(): Promise<Pick<WholesaleAccount, 'id' | 'name' | 'phone'> | null> {
  const session = await verifySession(cookies().get(RESELLER_COOKIE)?.value, 'reseller')
  if (!session) return null
  const acct = await db.wholesaleAccount.findUnique({ where: { id: session.sub } })
  if (!acct || !acct.isActive || acct.sessionVersion !== session.v) return null
  return { id: acct.id, name: acct.name, phone: acct.phone }
}

export function clientIp(): string {
  const h = headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown'
}
