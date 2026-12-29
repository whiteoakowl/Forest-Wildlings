import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BadgeSwitch } from '@/components/badge-switch'
import { Input, PageHead, Status, Table } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { getAllLevels } from '@/lib/content'
import { money } from '@/lib/format'
import { bookKinds } from '@/lib/markup'
import { resources } from '@/lib/resources'
import { db } from '@/lib/supabase/server'
export default async function Rows({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ q?: string; status?: string }> }) {
  const { resource } = await params, { q, status } = await searchParams, r = Object.hasOwn(resources, resource) ? resources[resource] : null
  if (!r) notFound()
  await requirePerm(r.perm)
  const levels = await getAllLevels()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (await db() as any).from(r.table).select('*').order(r.order).limit(1000)
  const all = (data ?? []) as Record<string, unknown>[], states = Object.keys(r.fields.find(x => x.n === 'status')?.opts ?? {}), label = (k: string) => k === 'retired' ? 'Archived' : k[0].toUpperCase() + k.slice(1), on = states.includes(status ?? '') ? status! : ''
  const rows = all.filter(x => (!on || x.status === on) && (!q || String(x[r.name]).toLowerCase().includes(q.toLowerCase()))), pk = r.pk ?? 'id'
  const show = (k: string, v: unknown) => k === 'status' ? <Status s={v === 'retired' ? 'archived' : String(v)} /> : k === 'level_id' ? levels.find(l => l.id === v)?.name ?? 'All' : k === 'price_cents' ? money(Number(v)) : k === 'kind' ? bookKinds[String(v)] : typeof v === 'boolean' ? v ? 'Yes' : 'No' : <span className="line-clamp-2">{String(v ?? '').replaceAll('_', ' ')}</span>
  return <><PageHead title={r.title} action={r.create && <Link className="btn" href={`/admin/${resource}/new`}>Add a {r.one}</Link>}>{r.intro}</PageHead>{!!states.length && <nav aria-label="Status" className="flex flex-wrap gap-2 mb-4">{['', ...states].map(k => <Link key={k} className={`btn btn-sm ${on === k ? '' : 'btn-line'}`} aria-current={on === k ? 'page' : undefined} href={k ? `/admin/${resource}?status=${k}` : `/admin/${resource}`}>{k ? label(k) : 'All'} ({k ? all.filter(x => x.status === k).length : all.length})</Link>)}</nav>}<form className="flex flex-wrap items-end gap-3 mb-5">{on && <input type="hidden" name="status" value={on} />}<Input label="Search" name="q" type="search" defaultValue={q} /><button className="btn btn-line">Search</button><span className="muted" role="status">{rows.length} shown</span></form><Table head={['Name', ...r.show.map(x => x[1]), ...(resource === 'badges' ? ['Show or hide'] : [])]} empty="Nothing here yet.">{rows.map(x => <tr key={String(x[pk])}><td><Link className="link" href={`/admin/${resource}/${x[pk]}`}>{String(x[r.name])}</Link></td>{r.show.map(([k]) => <td key={k}>{show(k, x[k])}</td>)}{resource === 'badges' && <td><BadgeSwitch id={String(x.id)} status={String(x.status)} name={String(x.name)} /></td>}</tr>)}</Table></>
}
