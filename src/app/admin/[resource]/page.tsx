import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Input, PageHead, Status, Table } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { getAllLevels } from '@/lib/content'
import { money } from '@/lib/format'
import { bookKinds } from '@/lib/markup'
import { resources } from '@/lib/resources'
import { db } from '@/lib/supabase/server'
export default async function Rows({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<{ q?: string }> }) {
  const { resource } = await params, { q } = await searchParams, r = Object.hasOwn(resources, resource) ? resources[resource] : null
  if (!r) notFound()
  await requirePerm(r.perm)
  const levels = await getAllLevels()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (await db() as any).from(r.table).select('*').order(r.order).limit(1000)
  const rows = ((data ?? []) as Record<string, unknown>[]).filter(x => !q || String(x[r.name]).toLowerCase().includes(q.toLowerCase())), pk = r.pk ?? 'id'
  const show = (k: string, v: unknown) => k === 'status' ? <Status s={v === 'retired' ? 'archived' : String(v)} /> : k === 'level_id' ? levels.find(l => l.id === v)?.name ?? 'All' : k === 'price_cents' ? money(Number(v)) : k === 'kind' ? bookKinds[String(v)] : typeof v === 'boolean' ? v ? 'Yes' : 'No' : <span className="line-clamp-2">{String(v ?? '').replaceAll('_', ' ')}</span>
  return <><PageHead title={r.title} action={r.create && <Link className="btn" href={`/admin/${resource}/new`}>Add a {r.one}</Link>}>{r.intro}</PageHead><form className="flex flex-wrap items-end gap-3 mb-5"><Input label="Search" name="q" type="search" defaultValue={q} /><button className="btn btn-line">Search</button><span className="muted" role="status">{rows.length} shown</span></form><Table head={['Name', ...r.show.map(x => x[1])]} empty="Nothing here yet.">{rows.map(x => <tr key={String(x[pk])}><td><Link className="link" href={`/admin/${resource}/${x[pk]}`}>{String(x[r.name])}</Link></td>{r.show.map(([k]) => <td key={k}>{show(k, x[k])}</td>)}</tr>)}</Table></>
}
