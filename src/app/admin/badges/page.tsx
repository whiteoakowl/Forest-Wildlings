import Link from 'next/link'
import { Patch } from '@/components/badge'
import { BadgeSwitch } from '@/components/badge-switch'
import { Empty, Input, PageHead, Select, Status, Table } from '@/components/ui'
import { getAllLevels } from '@/lib/content'
import { requirePerm } from '@/lib/auth'
import { resources } from '@/lib/resources'
import { db } from '@/lib/supabase/server'
const states = { draft: 'Draft', published: 'Published', retired: 'Archived' } as Record<string, string>
/** Badges, their categories and their requirements, in one place. */
export default async function Badges({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string }> }) {
  await requirePerm('curriculum.manage')
  const f = await searchParams, q = f.q?.trim().toLowerCase() ?? '', on = Object.hasOwn(states, f.status ?? '') ? f.status! : '', s = await db()
  const [{ data }, { data: cats }, levels] = await Promise.all([s.from('badges').select('id, name, motif, artwork_path, level_ids, status, category_id, badge_requirements(id, position, body, retired, level_id)').order('name').limit(1000), s.from('badge_categories').select('*').order('id'), getAllLevels()])
  const all = data ?? [], rows = all.filter(b => (!on || b.status === on) && (!f.category || String(b.category_id) === f.category) && (!q || b.name.toLowerCase().includes(q) || b.badge_requirements.some(r => r.body.toLowerCase().includes(q))))
  return <><PageHead title="Badges" action={<Link className="btn" href="/admin/badges/new">Add a badge</Link>}>{resources.badges.intro}</PageHead>
    <nav aria-label="Status" className="flex flex-wrap gap-2 mb-4">{['', ...Object.keys(states)].map(k => <Link key={k} className={`btn btn-sm ${on === k ? '' : 'btn-line'}`} aria-current={on === k ? 'page' : undefined} href={k ? `/admin/badges?status=${k}` : '/admin/badges'}>{k ? states[k] : 'All'} ({k ? all.filter(x => x.status === k).length : all.length})</Link>)}</nav>
    <form className="flex flex-wrap items-end gap-3 mb-6">{on && <input type="hidden" name="status" value={on} />}<Input label="Badge name or words in a requirement" name="q" type="search" defaultValue={f.q} /><Select label="Category" name="category" blank="All categories" defaultValue={f.category} options={(cats ?? []).map(c => [c.id, c.name])} /><button className="btn btn-line">Search</button><span className="muted" role="status">{rows.length} shown</span></form>
    {!rows.length && <Empty action={<Link className="link" href="/admin/badges">Show every badge</Link>}>No badge matches those choices.</Empty>}
    <div className="grid gap-10">{cats?.map(c => { const list = rows.filter(b => b.category_id === c.id); return list.length > 0 && <section key={c.id} className="grid gap-2"><div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-xl!">{c.name} ({list.length})</h2><Link className="link" href={`/admin/categories/${c.id}`} aria-label={`Change the category ${c.name}`}>Change category</Link></div><p className="muted">{c.description}</p>
      <Table head={['Badge', 'Levels', 'Status', 'Booklet', 'Show or hide']}>{list.map(b => { const reqs = b.badge_requirements.filter(r => !r.retired).sort((x, y) => (x.level_id ?? 0) - (y.level_id ?? 0) || x.position - y.position); return <tr key={b.id}><td><Link className="link flex items-center gap-3" href={`/admin/badges/${b.id}`}><Patch motif={b.motif} color={c.color} size={64} art={b.artwork_path} />{b.name}</Link></td><td>{levels.every(l => b.level_ids.includes(l.id)) ? 'All seven levels' : levels.filter(l => b.level_ids.includes(l.id)).map(l => l.name).join(', ')}</td><td><Status s={b.status === 'retired' ? 'archived' : b.status} /></td><td>{reqs.length ? <details open={!!q && !b.name.toLowerCase().includes(q)}><summary className="link w-fit">{reqs.length} to complete</summary><ul className="grid gap-1 mt-2">{reqs.map(r => <li key={r.id}><strong>{levels.find(l => l.id === r.level_id)?.name ?? 'Every level'}:</strong> {r.body}</li>)}</ul><Link className="link" href={`/admin/badges/${b.id}#requirements`}>Open the booklet</Link></details> : 'None yet'}</td><td><BadgeSwitch id={b.id} status={b.status} name={b.name} /></td></tr> })}</Table></section> })}</div></>
}
