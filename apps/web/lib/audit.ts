import type { Prisma } from '@prisma/client'
import { db } from './db'

export async function audit(
  userId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  details?: Prisma.InputJsonValue,
  ip?: string,
) {
  try {
    await db.auditLog.create({ data: { userId, action, entity, entityId, details, ip } })
  } catch (e) {
    console.error('audit log failed', e)
  }
}
