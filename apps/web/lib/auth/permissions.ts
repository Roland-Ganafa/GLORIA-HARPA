import type { Role } from '@prisma/client'

export type Permission =
  | 'dashboard.view'
  | 'orders.view'
  | 'orders.manage'
  | 'orders.create'
  | 'products.view'
  | 'products.manage'
  | 'costs.view' // product cost, packaging, margins, wholesale prices
  | 'stock.view'
  | 'stock.manage'
  | 'customers.view'
  | 'resellers.manage'
  | 'waitlist.view'
  | 'yoplug.manage'
  | 'settings.manage'
  | 'payments.manage'
  | 'users.manage'

const STAFF: Permission[] = [
  'dashboard.view',
  'orders.view',
  'orders.manage',
  'orders.create',
  'products.view',
  'stock.view',
  'stock.manage',
  'customers.view',
]

const MANAGER: Permission[] = [...STAFF, 'products.manage', 'costs.view', 'resellers.manage', 'waitlist.view', 'yoplug.manage']

const OWNER: Permission[] = [...MANAGER, 'settings.manage', 'payments.manage', 'users.manage']

const map: Record<Role, Set<Permission>> = {
  STAFF: new Set(STAFF),
  MANAGER: new Set(MANAGER),
  OWNER: new Set(OWNER),
}

export function can(role: Role, permission: Permission): boolean {
  return map[role]?.has(permission) ?? false
}
