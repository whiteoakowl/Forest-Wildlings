import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { PillarGrid } from '@/components/levels'
import { BadgeCard } from '@/components/badge'
import { db } from '@/lib/supabase/server'
import { getPillars } from '@/lib/content'
export const metadata = { title: 'Six Pillars', description: 'Explore, Cultivate, Create, Protect, Grow and Serve: the six pillars of Forest Wildlings.' }
export default async function Pillars() {
  const [pillars, { data }] = await Promise.all([getPillars(), (await db()).from('badges').select('slug, name, motif, artwork_path, pillar_key, badge_categories(color)').eq('status', 'published').order('name')])
  return <><Hero title="Six Pillars">Every badge, project and gathering grows from one of these.</Hero><div className="wrap band grid gap-14"><PillarGrid />{pillars.map(p => { const b = (data ?? []).filter(x => x.pillar_key === p.key); return <section key={p.key} className="grid gap-4"><div className="flex flex-wrap justify-between gap-2 items-end"><h2>{p.name}</h2><Link className="link" href={`/badges?pillar=${p.key}`}>All {b.length} {p.name} badges</Link></div><div className="grid-badges">{b.slice(0, 6).map(x => <BadgeCard key={x.slug} b={x} />)}</div></section> })}</div></>
}
