'use client'
import { startTransition, useActionState, useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import type { FormState } from '@/lib/action'

const never = () => () => {}
/** Every form in the app: pending state, error summary, field errors and success message. Typed answers survive an error. */
export function Form({ action, children, submit = 'Save', className = 'grid gap-4', confirm, confirmIf, small, tone, hidden, reset, disabled }: {
  action: (s: FormState, fd: FormData) => Promise<FormState>; children?: ReactNode; submit?: string; className?: string; confirm?: string
  /** Ask only when this answer has been given. */ confirmIf?: string
  small?: boolean; tone?: 'line' | 'clay'; hidden?: Record<string, string | number | boolean | null | undefined>; reset?: boolean; disabled?: boolean
}) {
  const [state, run, pending] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  // Until the page's script is ready, a press would send the form the old way and put the answers, even a password, in the web address.
  const ready = useSyncExternalStore(never, () => true, () => false)
  useEffect(() => {
    const f = ref.current
    if (!f || !state) return
    f.querySelectorAll('[aria-invalid]').forEach(e => { e.removeAttribute('aria-invalid'); (e as HTMLInputElement).setCustomValidity?.('') })
    if (state.ok && reset) f.reset()
    for (const name of Object.keys(state.fields ?? {})) f.querySelector(`[name="${name}"],[name="${name}[]"]`)?.setAttribute('aria-invalid', 'true')
    f.querySelector<HTMLElement>('[aria-invalid]')?.focus()
  }, [state, reset])
  return (
    <form ref={ref} method="post" className={className} onSubmit={e => {
      e.preventDefault()
      const fd = new FormData(e.currentTarget)
      if (confirm && (!confirmIf || fd.has(confirmIf)) && !window.confirm(confirm)) return
      // Dates are typed in the person's own time zone and sent as an exact moment.
      e.currentTarget.querySelectorAll<HTMLInputElement>('input[data-when]').forEach(i => { if (i.value) fd.set(i.name, new Date(i.value).toISOString()) })
      startTransition(() => run(fd))
    }}>
      {Object.entries(hidden ?? {}).map(([k, v]) => v != null && <input key={k} type="hidden" name={k} value={String(v)} />)}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button className={`btn ${small ? 'btn-sm' : ''} ${tone ? `btn-${tone}` : ''}`} disabled={pending || disabled || !ready}>{pending ? 'Working…' : submit}</button>
        <div role="status" aria-live="polite">
          {state?.ok && <span className="text-forest font-bold text-sm">✓ {state.ok}</span>}
          {state?.error && <span className="text-[#8a2f1d] font-bold text-sm">{state.error}{Object.values(state.fields ?? {}).length > 0 && <> {[...new Set(Object.values(state.fields!))].join('. ')}.</>}</span>}
        </div>
      </div>
    </form>)
}
