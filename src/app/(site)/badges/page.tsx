import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { BadgeCard } from '@/components/badge'
import { Empty, Input, Select } from '@/components/ui'
import { db } from '@/lib/supabase/server'
import { getLevels, getPillars } from '@/lib/content'
export const metadata = { title: 'Badge Program', description: 'Browse original Forest Wildlings badges by level, pillar and category.' }
export default async function Badges({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const f = await searchParams, s = await db()
  let q = s.from('badges').select('slug, name, motif, artwork_path, category_id, badge_categories(color)').eq('status', 'published').order('name')
  if (/^[1-7]$/.test(f.level ?? '')) q = q.contains('level_ids', [Number(f.level)])
  if (f.pillar) q = q.eq('pillar_key', f.pillar)
  if (/^\d+$/.test(f.category ?? '')) q = q.eq('category_id', Number(f.category))
  if (f.q) q = q.ilike('name', `%${f.q.replace(/[%_\\]/g, '')}%`)
  const [{ data }, { data: cats }, levels, pillars] = await Promise.all([q, s.from('badge_categories').select('*').order('id'), getLevels(), getPillars()])
  return <><Hero title="Badge Program">Each badge has three stages. <strong>Discover</strong> is a first try, <strong>Develop</strong> is real practice, and <strong>Master</strong> means you can teach it or give it away.</Hero>
    <div className="wrap band grid gap-10">
      <form className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-end" role="search"><Input label="Search" name="q" type="search" defaultValue={f.q} /><Select label="Level" name="level" blank="All levels" defaultValue={f.level} options={levels.map(l => [l.id, l.name])} /><Select label="Pillar" name="pillar" blank="All pillars" defaultValue={f.pillar} options={pillars.map(p => [p.key, p.name])} /><Select label="Category" name="category" blank="All categories" defaultValue={f.category} options={(cats ?? []).map(c => [c.id, c.name])} /><button className="btn">Show badges</button></form>
      <p role="status" className="muted">{data?.length ?? 0} badges</p>
      {!data?.length && <Empty action={<Link className="link" href="/badges">Clear the filters</Link>}>No badge matches those choices.</Empty>}
      {cats?.map(c => { const b = (data ?? []).filter(x => x.category_id === c.id); return b.length > 0 && <section key={c.id} className="grid gap-4"><div><h2>{c.name}</h2><p className="muted">{c.description}</p></div><div className="grid-badges">{b.map(x => <BadgeCard key={x.slug} b={x} />)}</div></section> })}
    </div></>
}
