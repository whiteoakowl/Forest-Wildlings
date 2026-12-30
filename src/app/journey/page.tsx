import Link from 'next/link'
import { startAward } from '@/app/actions/family'
import { Emblem } from '@/components/badge'
import { Form } from '@/components/form'
import { LevelTrail } from '@/components/levels'
import { When } from '@/components/local-time'
import { Earned, InProgress, loadRecord } from '@/components/record'
import { Card, List } from '@/components/ui'
import { requireChild } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { hours } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Journey() {
  const { child: c } = await requireChild(), s = await db()
  const [r, levels, { data: next }, { data: award }] = await Promise.all([loadRecord(c.id), getLevels(), s.from('event_registrations').select('events!inner(id, title, starts_at)').eq('child_id', c.id).eq('status', 'registered').gte('events.ends_at', new Date().toISOString()).limit(20), s.from('award_applications').select('id').eq('child_id', c.id).maybeSingle()])
  const l = levels.find(x => x.id === c.level_id), young = (c.level_id ?? 9) <= 2, e = (next ?? []).map(n => n.events).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0]
  const tiles: [string, string, string, string][] = [['/library', 'My Guidebook', 'book', '#729872'], ['/journey/journal', 'My Journal', 'feather', '#4f8fae'], ['/journey/badges', 'My Badges', 'star', '#b07d2e'], ['/journey/adventures', 'My Adventures', 'pack', '#8f5842']]
  return <div className="grid gap-8"><div className="rounded-3xl p-6 flex flex-wrap items-center gap-6" style={{ background: `color-mix(in srgb, ${l?.color ?? '#729872'} 18%, white)` }}>{l && <Emblem art={l.artwork_path} motif={l.motif} color={l.color} size={young ? 140 : 110} />}<div className="grid gap-1"><p>Hello,</p><h1>{c.first_name}</h1><p className="font-serif text-xl">You are walking with the {l?.name}.</p>{!young && <p className="muted">{r.earned.length} {r.earned.length === 1 ? 'badge' : 'badges'} and {hours(r.total)} of service so far</p>}</div></div>
    <ul className="grid gap-4 grid-cols-2 lg:grid-cols-4">{tiles.map(([h, t, m, col]) => <li key={h}><Link href={h} className="card grid justify-items-center gap-3 text-center hover:border-forest"><Emblem motif={m} color={col} size={young ? 120 : 84} /><strong className="font-serif text-lg">{t}</strong></Link></li>)}</ul>
    {e && <Card title="Your next adventure"><p className="font-serif text-xl">{e.title}</p><p><When at={e.starts_at} /></p></Card>}
    <Card title="What I am working on"><InProgress r={r} /></Card>
    {!young && l && <div className="grid gap-6 lg:grid-cols-2"><Card title="Challenges to try"><List items={l.outdoor_challenges} /></Card><Card title={(c.level_id ?? 0) >= 5 ? 'Lead something' : 'Help someone'}><List items={(c.level_id ?? 0) >= 5 ? l.leadership_opportunities : l.service_opportunities} /></Card></div>}
    {c.level_id === 7 && <Card title="Forest Master Award"><p className="mb-4">Our highest youth award. It takes most people two years.</p>{award ? <Link className="btn" href={`/award/${award.id}`}>Open my application</Link> : <Form action={startAward} hidden={{ child: c.id }} submit="Begin my application" />}</Card>}
    <Card title="Badges I have earned"><Earned r={{ ...r, earned: r.earned.slice(0, 6) }} /></Card>{!young && <LevelTrail current={c.level_id} />}</div>
}
