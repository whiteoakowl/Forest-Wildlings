'use client'
import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { eventKinds } from '@/lib/format'
import { When } from './local-time'
export type CalEvent = { id: string; title: string; kind: string; starts_at: string; ends_at: string; location: string; status: string; href: string; note?: string }
const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, none = () => () => {}
/** Month, week and list views, in the reader's own time zone. */
export function Calendar({ events }: { events: CalEvent[] }) {
  const ready = useSyncExternalStore(none, () => true, () => false)
  const [view, setView] = useState<'list' | 'month' | 'week'>('list'), [at, setAt] = useState(() => new Date())
  const btn = 'btn btn-sm btn-line'
  const move = (n: number) => setAt(d => view === 'month' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear(), d.getMonth(), d.getDate() + n * 7))
  const start = view === 'month' ? new Date(at.getFullYear(), at.getMonth(), 1 - new Date(at.getFullYear(), at.getMonth(), 1).getDay()) : new Date(at.getFullYear(), at.getMonth(), at.getDate() - at.getDay())
  const days = Array.from({ length: view === 'month' ? 42 : 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  return <div className="grid gap-4"><div className="flex flex-wrap items-center gap-2"><div role="group" aria-label="Calendar view" className="flex gap-1">{(['list', 'week', 'month'] as const).map(v => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`btn btn-sm ${view === v ? '' : 'btn-line'}`}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
    {view !== 'list' && ready && <><button type="button" className={btn} onClick={() => move(-1)} aria-label="Earlier"><ChevronLeft size={18} /></button><strong aria-live="polite">{at.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</strong><button type="button" className={btn} onClick={() => move(1)} aria-label="Later"><ChevronRight size={18} /></button></>}</div>
    {view === 'list' || !ready ? <ul className="grid gap-3">{events.length ? events.map(e => <li key={e.id}><Link href={e.href} className="card p-4! block hover:border-forest"><span className="flex flex-wrap gap-2 mb-1"><span className="tag">{eventKinds[e.kind]}</span>{e.status === 'cancelled' && <span className="tag tag-clay">Cancelled</span>}{e.note && <span className="tag tag-sand">{e.note}</span>}</span><strong className="font-serif text-lg">{e.title}</strong><span className="block"><When at={e.starts_at} end={e.ends_at} /></span><span className="muted">{e.location}</span></Link></li>) : <li className="panel muted text-center">Nothing is planned yet.</li>}</ul>
      : <div className="scroll"><div className="grid grid-cols-7 min-w-[42rem] border-t border-l border-soft bg-white">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="p-2 text-sm font-bold bg-pale border-r border-b border-soft">{d}</div>)}{days.map(d => <div key={key(d)} className={`p-1.5 border-r border-b border-soft ${view === 'month' ? 'min-h-24' : 'min-h-60'} ${view === 'month' && d.getMonth() !== at.getMonth() ? 'bg-ivory' : ''}`}><span className={`text-sm ${key(d) === key(new Date()) ? 'bg-forest text-white rounded-full px-2 py-0.5' : 'muted'}`}>{d.getDate()}</span>{events.filter(e => key(new Date(e.starts_at)) === key(d)).map(e => <Link key={e.id} href={e.href} className={`block mt-1 rounded-md bg-soft px-1.5 py-1 text-xs font-bold hover:bg-light ${e.status === 'cancelled' ? 'line-through' : ''}`}>{new Date(e.starts_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} {e.title}</Link>)}</div>)}</div></div>}
  </div>
}
