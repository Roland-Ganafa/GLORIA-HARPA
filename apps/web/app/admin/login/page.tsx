import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getAdminUser } from '@/lib/auth/guard'
import { LoginForm } from './LoginForm'
import { Wordmark } from '@/components/ui/primitives'

export const metadata: Metadata = { title: 'Sign in', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLogin() {
  if (await getAdminUser()) redirect('/admin')
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <Wordmark />
          <h1 className="mt-4 text-[34px]">Shop admin</h1>
          <p className="mt-1 text-[15px] text-muted">Sign in to manage orders, stock and products.</p>
        </div>
        <div className="card mt-6 p-6">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
