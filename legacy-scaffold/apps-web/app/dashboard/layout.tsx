import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import DashboardNavigation from '@/components/dashboard/DashboardNavigation'

export const metadata = {
  title: 'Dashboard',
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()

  if (!session) {
    redirect('/auth/login')
  }

  return (
    <div className="flex h-screen bg-cream-50">
      {/* Sidebar */}
      <DashboardNavigation />

      {/* Main content */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
