import 'server-only'
import Link from 'next/link'
import { getAllLevels, getPillars } from '@/lib/content'
import { db } from '@/lib/supabase/server'
import { BadgeCard } from './badge'
import { Empty, Input, Select } from './ui'

/** Every published badge, with search. The public site, the family portal and the leader portal all show this one list. */
export async function BadgeList({ f, path }: { f: Record<string, string>; path: string }) {
  const s = await db()
  let q = s.from('badges').select('slug, name, motif, artwork_path, category_id, level_ids, badge_categories(color)').eq('status', 'published').order('name')
  if (/^[1-8]$/.test(f.level ?? '')) q = q.contains('level_ids', [Number(f.level)])
  if (f.pillar) q = q.eq('pillar_key', f.pillar)
  if (/^\d+$/.test(f.category ?? '')) q = q.eq('category_id', Number(f.category))
  if (f.q) q = q.ilike('name', `%${f.q.replace(/[%_\\]/g, '')}%`)
  const [{ data }, { data: cats }, levels, pillars] = await Promise.all([q, s.from('badge_categories').select('*').order('id'), getAllLevels(), getPillars()])
  const from = (ids: number[]) => { const l = levels.filter(x => ids.includes(x.id)); return l.length === levels.length ? 'All levels' : l.length ? `${l[0].name}${l.length > 1 ? ' and up' : ''}` : undefined }
  return <div className="grid gap-10">
      <form className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-end" role="search"><Input label="Search" name="q" type="search" defaultValue={f.q} /><Select label="Level" name="level" blank="All levels" defaultValue={f.level} options={levels.map(l => [l.id, l.name])} /><Select label="Pillar" name="pillar" blank="All pillars" defaultValue={f.pillar} options={pillars.map(p => [p.key, p.name])} /><Select label="Category" name="category" blank="All categories" defaultValue={f.category} options={(cats ?? []).map(c => [c.id, c.name])} /><button className="btn">Show badges</button></form>
      <p role="status" className="muted">{data?.length ?? 0} badges</p>
      {!data?.length && <Empty action={<Link className="link" href={path}>Clear the filters</Link>}>No badge matches those choices.</Empty>}
      {cats?.map(c => { const b = (data ?? []).filter(x => x.category_id === c.id); return b.length > 0 && <section key={c.id} className="grid gap-4"><div><h2>{c.name}</h2><p className="muted">{c.description}</p></div><div className="grid-badges">{b.map(x => <BadgeCard key={x.slug} b={x} note={from(x.level_ids)} />)}</div></section> })}
    </div>
}
