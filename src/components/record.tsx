import { Award } from 'lucide-react'
import { BadgeCard } from './badge'
import { TaskExtra } from './task'
import { Card, Empty, Meter, Status, Table } from './ui'
import { db } from '@/lib/supabase/server'
import { day, hours, stages, sum } from '@/lib/format'
import { getLevels } from '@/lib/content'

/** Draft badges are hidden from everyone, even staff, on member pages. The record itself is kept and returns when the badge is published. */
export const shown = (b: { status: string } | null) => !!b && b.status !== 'draft'
export async function loadRecord(child: string) {
  const s = await db()
  const [a, e, h, c, v, t] = await Promise.all([
    s.from('badge_assignments').select('id, stage, status, level_id, badges(id, status, slug, name, motif, artwork_path, badge_categories(color), badge_requirements(id, stage, position, body, retired, kind, level_id, details, file_path, file_name)), badge_requirement_completions(requirement_id)').eq('child_id', child).in('status', ['in_progress', 'ready']).order('created_at'),
    s.from('earned_badges').select('*, badges(status, slug, name, motif, artwork_path, badge_categories(color))').eq('child_id', child).order('earned_on', { ascending: false }),
    s.from('level_history').select('*').eq('child_id', child).order('created_at'),
    s.from('certificates').select('*').eq('child_id', child).order('issued_on', { ascending: false }),
    s.from('service_submissions').select('*').eq('child_id', child).order('served_on', { ascending: false }),
    s.from('attendance').select('status, events(title, starts_at)').eq('child_id', child).limit(200)])
  const active = (a.data ?? []).filter(x => shown(x.badges)).map(x => { const reqs = (x.badges?.badge_requirements ?? []).filter(r => r.stage === x.stage && !r.retired && (r.level_id == null || r.level_id === x.level_id)).sort((p, q) => p.position - q.position), done = new Set(x.badge_requirement_completions.map(r => r.requirement_id)); return { ...x, reqs, done, n: reqs.filter(r => done.has(r.id)).length } })
  return { active, earned: (e.data ?? []).filter(x => shown(x.badges)), history: h.data ?? [], certs: c.data ?? [], service: v.data ?? [], attendance: t.data ?? [], total: sum((v.data ?? []).filter(x => x.status === 'approved').map(x => x.hours)) }
}
export type Record_ = Awaited<ReturnType<typeof loadRecord>>
export function InProgress({ r }: { r: Record_ }) {
  if (!r.active.length) return <Empty>No badges are in progress. A leader can assign one to begin.</Empty>
  return <ul className="grid gap-4 md:grid-cols-2">{r.active.map(a => <li key={a.id} className="panel grid gap-3 content-start"><div className="flex justify-between gap-2"><h3>{a.badges?.name}</h3><span className="tag">{stages[a.stage]}</span></div><Meter value={a.n} max={a.reqs.length} label={`${a.badges?.name} progress`} /><p className="text-sm muted">{a.n} of {a.reqs.length} done{a.status === 'ready' && ', waiting for your leader’s approval'}</p><ul className="grid gap-1.5">{a.reqs.map(q => <li key={q.id} className="flex gap-2"><span aria-hidden className={`mt-1 size-5 shrink-0 grid place-items-center rounded-full border-2 border-forest text-xs ${a.done.has(q.id) ? 'bg-forest text-white' : ''}`}>{a.done.has(q.id) && '✓'}</span><div className="min-w-0">{q.body}<span className="sr-only">{a.done.has(q.id) ? ' (done)' : ' (to do)'}</span><TaskExtra t={q} /></div></li>)}</ul></li>)}</ul>
}
export function Earned({ r }: { r: Record_ }) {
  if (!r.earned.length) return <Empty>The first badge will appear here, and stay here.</Empty>
  return <div className="grid-badges">{r.earned.map(e => e.badges && <BadgeCard key={e.id} b={{ ...e.badges, name: e.badge_name }} stage={e.stage} note={`${stages[e.stage]}, ${day(e.earned_on)}`} />)}</div>
}
export function Certificates({ r }: { r: Record_ }) {
  if (!r.certs.length) return <Empty>Certificates are made automatically for badges, new levels and service milestones.</Empty>
  return <ul className="grid gap-3 sm:grid-cols-2">{r.certs.map(c => <li key={c.id}><a className="panel p-4! flex gap-3 items-center hover:bg-soft" href={`/api/pdf/certificate/${c.id}`} target="_blank"><Award className="text-clay shrink-0" aria-hidden /><span><strong className="block">{c.title}</strong><span className="muted text-sm">{[c.detail, day(c.issued_on)].filter(Boolean).join(', ')}. Open PDF</span></span></a></li>)}</ul>
}
export async function History({ r }: { r: Record_ }) {
  const levels = await getLevels()
  return <div className="grid gap-6"><Card title="Levels"><ol className="grid gap-2">{r.history.map(h => <li key={h.id}><strong>{levels.find(l => l.id === h.level_id)?.name}</strong> <span className="muted">since {day(h.created_at)}. {h.reason}</span></li>)}{!r.history.length && <li className="muted">No level recorded yet.</li>}</ol></Card>
    <Card title={`Service: ${hours(r.total)}`}><Table head={['Date', 'Project', 'Hours', 'Status']} empty="No service recorded yet.">{r.service.map(v => <tr key={v.id}><td>{day(v.served_on)}</td><td>{v.project_name}</td><td>{v.hours}</td><td><Status s={v.status} /></td></tr>)}</Table></Card>
    <Card title="Attendance"><p>{r.attendance.filter(a => a.status === 'present').length} events attended, {r.attendance.filter(a => a.status !== 'present').length} missed.</p></Card></div>
}
