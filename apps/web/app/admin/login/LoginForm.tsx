'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { loginAction } from '../actions'
import { Alert, buttonClass } from '@/components/ui/primitives'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className={buttonClass('primary', 'lg', 'w-full')}>
      {pending ? 'Signing in…' : 'Sign in'}
    </button>
  )
}

export function LoginForm() {
  const [state, action] = useFormState(loginAction, {})
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="field-label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="username" className="field-input" />
      </div>
      <div>
        <label htmlFor="password" className="field-label">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="field-input" />
      </div>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <SubmitButton />
    </form>
  )
}
