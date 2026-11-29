import Link from 'next/link'
import { signOut } from 'next-auth/react'

export default function DashboardNavigation() {
  return (
    <nav className="w-64 bg-white border-r border-cream-300 shadow-sm flex flex-col h-full">
      {/* Logo */}
      <div className="p-6 border-b border-cream-300">
        <Link href="/dashboard" className="font-display text-2xl text-gold-500">
          GLORIA HARPA
        </Link>
        <p className="text-sm text-brown-600 mt-1">Merchant Dashboard</p>
      </div>

      {/* Navigation Links */}
      <ul className="flex-1 p-4 space-y-2 overflow-y-auto">
        <li>
          <NavLink href="/dashboard" icon="📊">
            Overview
          </NavLink>
        </li>
        <li>
          <NavLink href="/dashboard/products" icon="📦">
            Products
          </NavLink>
        </li>
        <li>
          <NavLink href="/dashboard/categories" icon="🏷️">
            Categories
          </NavLink>
        </li>
        <li>
          <NavLink href="/dashboard/inventory" icon="📈">
            Inventory
          </NavLink>
        </li>
        <li>
          <NavLink href="/dashboard/orders" icon="💬">
            Enquiries
          </NavLink>
        </li>

        <hr className="my-4 border-cream-200" />

        <li>
          <NavLink href="/dashboard/profile" icon="⚙️">
            Profile
          </NavLink>
        </li>
        <li>
          <NavLink href="/dashboard/plug-integration" icon="🔌">
            Plug Integration
          </NavLink>
        </li>
      </ul>

      {/* Footer */}
      <div className="p-4 border-t border-cream-300 space-y-2">
        <button
          onClick={() => signOut()}
          className="w-full px-4 py-2 text-center text-brown-700 hover:bg-cream-100 rounded-lg transition text-sm"
        >
          Sign Out
        </button>
      </div>
    </nav>
  )
}

function NavLink({
  href,
  icon,
  children,
}: {
  href: string
  icon: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-cream-50 text-brown-700 hover:text-gold-500 transition"
    >
      <span>{icon}</span>
      <span className="font-body">{children}</span>
    </Link>
  )
}
