import type { Metadata } from 'next'
import { db } from '@/lib/db'
import { requireAdminPage } from '@/lib/auth/guard'
import { can, type Permission } from '@/lib/auth/permissions'
import { AdminNav, type NavItem } from '@/components/admin/AdminNav'
import { logoutAction } from '../actions'

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPage('dashboard.view')
  const [pending, applications] = await Promise.all([
    db.order.count({ where: { status: 'PENDING' } }),
    can(user.role, 'resellers.manage') ? db.resellerApplication.count({ where: { status: 'PENDING' } }) : Promise.resolve(0),
  ])
  const all: (NavItem & { perm: Permission })[] = [
    { href: '/admin', label: 'Dashboard', icon: 'dashboard', perm: 'dashboard.view' },
    { href: '/admin/orders', label: 'Orders', icon: 'orders', perm: 'orders.view', badge: pending },
    { href: '/admin/products', label: 'Products', icon: 'products', perm: 'products.view' },
    { href: '/admin/collections', label: 'Collections', icon: 'collections', perm: 'products.manage' },
    { href: '/admin/stock', label: 'Stock', icon: 'stock', perm: 'stock.view' },
    { href: '/admin/customers', label: 'Customers', icon: 'customers', perm: 'customers.view' },
    { href: '/admin/resellers', label: 'Resellers', icon: 'resellers', perm: 'resellers.manage', badge: applications },
    { href: '/admin/waitlist', label: 'Waitlist', icon: 'waitlist', perm: 'waitlist.view' },
    { href: '/admin/yoplug', label: 'Yo Plug sync', icon: 'yoplug', perm: 'yoplug.manage' },
    { href: '/admin/settings', label: 'Settings', icon: 'settings', perm: 'dashboard.view' },
  ]
  const items = all.filter((i) => can(user.role, i.perm)).map(({ perm: _p, ...i }) => i)
  return (
    <div className="min-h-screen bg-cream lg:flex">
      <AdminNav items={items} user={{ name: user.name, role: user.role }} logout={logoutAction} />
      <main id="main" className="min-w-0 flex-1 px-4 pb-16 pt-6 md:px-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  )
}
