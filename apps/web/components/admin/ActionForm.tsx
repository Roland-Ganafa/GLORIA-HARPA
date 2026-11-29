'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { useEffect, useRef, type ReactNode } from 'react'
import type { ActionState } from '@/app/admin/action-utils'
import { Alert, buttonClass } from '../ui/primitives'

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>

/** A form bound to an admin server action, with pending state and an accessible result message. */
export function ActionForm({
  action,
  children,
  className = '',
  resetOnSuccess = false,
  encType,
}: {
  action: Action
  children: ReactNode
  className?: string
  resetOnSuccess?: boolean
  encType?: 'multipart/form-data'
}) {
  const [state, formAction] = useFormState(action, {})
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset()
  }, [state, resetOnSuccess])
  return (
    <form ref={ref} action={formAction} className={className} encType={encType}>
      {children}
      <div aria-live="polite">
        {state.error && <Alert tone="error" className="mt-3">{state.error}</Alert>}
        {state.ok && state.message && (
          <Alert tone="success" className="mt-3">
            {state.message}
            {state.secret && (
              <span className="mt-2 block select-all rounded-xl bg-paper px-3 py-2 font-mono text-[17px] font-bold tracking-wider text-mocha">
                {state.secret}
              </span>
            )}
          </Alert>
        )}
      </div>
    </form>
  )
}

export function Submit({
  children,
  variant = 'primary',
  size = 'sm',
  className = '',
  name,
  value,
  confirm,
}: {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'blush'
  size?: 'sm' | 'md'
  className?: string
  name?: string
  value?: string
  confirm?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault()
      }}
      className={buttonClass(variant, size, className)}
    >
      {pending ? 'Saving…' : children}
    </button>
  )
}
