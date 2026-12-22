'use client'
import { useSyncExternalStore } from 'react'
const none = () => () => {}
/** Shows a moment in the reader's own time zone. The server first renders UTC, marked as such. */
export function When({ at, end, dateOnly }: { at: string; end?: string; dateOnly?: boolean }) {
  const local = useSyncExternalStore(none, () => true, () => false)
  const zone = local ? undefined : 'UTC'
  const f = new Intl.DateTimeFormat('en-US', dateOnly ? { dateStyle: 'medium', timeZone: zone } : { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: zone, timeZoneName: local ? undefined : 'short' })
  return <time dateTime={at}>{end && !dateOnly ? f.formatRange(new Date(at), new Date(end)) : f.format(new Date(at))}</time>
}
/** A date-and-time input that submits an exact instant, whatever zone the server runs in. */
export function WhenInput({ name, label, value, required = true }: { name: string; label: string; value?: string; required?: boolean }) {
  const local = useSyncExternalStore(none, () => true, () => false)
  const d = value && local ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''
  return <label className="field"><span>{label}</span><input key={d} className="input" type="datetime-local" required={required} defaultValue={d} onChange={e => { const h = e.currentTarget.nextElementSibling as HTMLInputElement; h.value = e.currentTarget.value ? new Date(e.currentTarget.value).toISOString() : '' }} /><input key={`${d}h`} type="hidden" name={name} defaultValue={value ?? ''} /></label>
}
