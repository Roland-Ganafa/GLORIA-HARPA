'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Alert, Button } from '../ui/primitives'

/**
 * Posts a form's fields as JSON to an API route, with accessible errors and a success state.
 * Checkbox values are sent as booleans.
 */
export function SimpleForm({
  action,
  submitLabel,
  success,
  children,
  onSuccessRedirect,
}: {
  action: string
  submitLabel: string
  success: ReactNode
  children: ReactNode
  onSuccessRedirect?: string
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  const errRef = useRef<HTMLDivElement>(null)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data: Record<string, unknown> = {}
    new FormData(form).forEach((v, k) => {
      if (typeof v === 'string' && v.trim() !== '') data[k] = v
    })
    form.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((c) => (data[c.name] = c.checked))
    setState('busy')
    setError(null)
    try {
      const res = await fetch(action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json?.error?.message ?? 'Something went wrong. Please try again.')
        setState('idle')
        setTimeout(() => errRef.current?.focus(), 0)
        return
      }
      if (onSuccessRedirect) {
        window.location.href = onSuccessRedirect
        return
      }
      setState('done')
    } catch {
      setError("You seem to be offline. Nothing was sent — try again when you're back online.")
      setState('idle')
    }
  }

  if (state === 'done') return <Alert tone="success">{success}</Alert>

  return (
    <form onSubmit={submit} className="space-y-4">
      {children}
      <div ref={errRef} tabIndex={-1} className="outline-none">
        {error && <Alert tone="error">{error}</Alert>}
      </div>
      <Button type="submit" size="lg" disabled={state === 'busy'} className="w-full sm:w-auto">
        {state === 'busy' ? 'Sending…' : submitLabel}
      </Button>
    </form>
  )
}

export function Field({
  name,
  label,
  type = 'text',
  required,
  hint,
  placeholder,
  autoComplete,
  inputMode,
  maxLength = 120,
  textarea,
}: {
  name: string
  label: string
  type?: string
  required?: boolean
  hint?: string
  placeholder?: string
  autoComplete?: string
  inputMode?: 'tel' | 'email' | 'numeric' | 'text'
  maxLength?: number
  textarea?: boolean
}) {
  const id = `f-${name}`
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label} {!required && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {textarea ? (
        <textarea id={id} name={name} className="field-input" required={required} placeholder={placeholder} maxLength={maxLength} aria-describedby={hint ? `${id}-hint` : undefined} />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          className="field-input"
          required={required}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
      )}
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
    </div>
  )
}
