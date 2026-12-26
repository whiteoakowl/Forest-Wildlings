'use client'
import { startTransition, useActionState, useEffect, useRef, type ReactNode } from 'react'
import type { FormState } from '@/lib/action'

/** Every form in the app: pending state, error summary, field errors and success message. Typed answers survive an error. */
export function Form({ action, children, submit = 'Save', className = 'grid gap-4', confirm, small, tone, hidden, reset, disabled }: {
  action: (s: FormState, fd: FormData) => Promise<FormState>; children?: ReactNode; submit?: string; className?: string; confirm?: string
  small?: boolean; tone?: 'line' | 'clay'; hidden?: Record<string, string | number | boolean | null | undefined>; reset?: boolean; disabled?: boolean
}) {
  const [state, run, pending] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const f = ref.current
    if (!f || !state) return
    f.dispatchEvent(new Event('answered'))
    f.querySelectorAll('[aria-invalid]').forEach(e => { e.removeAttribute('aria-invalid'); (e as HTMLInputElement).setCustomValidity?.('') })
    if (state.ok && reset) f.reset()
    for (const name of Object.keys(state.fields ?? {})) f.querySelector(`[name="${name}"],[name="${name}[]"]`)?.setAttribute('aria-invalid', 'true')
    f.querySelector<HTMLElement>('[aria-invalid]')?.focus()
  }, [state, reset])
  return (
    <form ref={ref} className={className} onSubmit={e => {
      e.preventDefault()
      if (confirm && !window.confirm(confirm)) return
      const fd = new FormData(e.currentTarget)
      startTransition(() => run(fd))
    }}>
      {Object.entries(hidden ?? {}).map(([k, v]) => v != null && <input key={k} type="hidden" name={k} value={String(v)} />)}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button className={`btn ${small ? 'btn-sm' : ''} ${tone ? `btn-${tone}` : ''}`} disabled={pending || disabled}>{pending ? 'Working…' : submit}</button>
        <div role="status" aria-live="polite">
          {state?.ok && <span className="text-forest font-bold text-sm">✓ {state.ok}</span>}
          {state?.error && <span className="text-[#8a2f1d] font-bold text-sm">{state.error}{Object.values(state.fields ?? {}).length > 0 && <> {[...new Set(Object.values(state.fields!))].join('. ')}.</>}</span>}
        </div>
      </div>
    </form>)
}
