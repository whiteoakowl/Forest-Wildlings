import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Emblem, BadgeCard } from '@/components/badge'
import { List } from '@/components/ui'
import { db } from '@/lib/supabase/server'
import { getAllLevels } from '@/lib/content'
type P = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: P) { const { slug } = await params; const l = (await getAllLevels()).find(x => x.slug === slug); return l ? { title: l.name, description: `${l.tagline} ${l.grades}.` } : {} }
export default async function LevelPage({ params }: P) {
  const { slug } = await params
  const levels = await getAllLevels(), l = levels.find(x => x.slug === slug)
  if (!l) notFound()
  const { data } = await (await db()).from('badges').select('slug, name, motif, artwork_path, badge_categories(color)').eq('status', 'published').contains('level_ids', [l.id]).order('name')
  const next = levels[levels.indexOf(l) + 1], adult = l.audience === 'adult', on = next?.audience === 'youth'
  const parts: [string, string[]][] = [[adult ? 'What Elders practice' : 'What children learn', l.learning_objectives], ['Through the seasons', l.seasonal_activities], ['Outdoor challenges', l.outdoor_challenges], ['Practical skills', l.practical_skills], ['Ways to serve', l.service_opportunities], ['Leadership', l.leadership_opportunities], [adult ? 'Six promises' : on ? `Ready for ${next!.name}` : 'Completing the path', l.advancement_expectations]]
  return <><div style={{ background: `color-mix(in srgb, ${l.color} 20%, #f2f3f0)` }}><div className="wrap py-10 md:py-14 flex flex-wrap items-center gap-8"><Emblem art={l.artwork_path} motif={l.motif} color={l.color} size={150} /><div className="grid gap-2 flex-1 min-w-[260px]"><h1>{l.name}</h1><p className="font-bold">{l.grades}</p>{l.mascot && <p>Our mascot: {l.mascot}</p>}<p className="font-serif text-xl">{l.tagline}</p><p className="max-w-[62ch]">{l.description}</p></div></div></div>
    <div className="wrap band grid gap-12"><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{parts.filter(p => p[1].length).map(([t, i]) => <section key={t} className="card"><h2 className="text-lg! mb-3">{t}</h2><List items={i} /></section>)}</div>
      {adult ? <section className="panel prose"><h2 className="mt-0!">How to join</h2><p>Any adult with an account can join. There is no application, and your path is private to you.</p><p>Being an Elder gives no access to children, groups or records. Adults who help with children apply through a group and are screened first.</p><p>Every badge booklet has a page for Elders. <Link className="link" href="/badges?level=8">See the badges</Link>.</p></section> : <section className="grid gap-4"><h2>{data?.length} badges to choose from</h2><div className="grid-badges">{data?.map(b => <BadgeCard key={b.slug} b={b} />)}</div></section>}
      <div className="flex flex-wrap gap-3">{adult ? <Link className="btn" href="/family/elders">Join the Woodland Elders</Link> : <Link className="btn" href={`/groups?level=${l.id}`}>Find a {l.name} group</Link>}{next && <Link className="btn btn-line" href={`/levels/${next.slug}`}>{on ? 'Next level' : 'For adults'}: {next.name}</Link>}</div></div></>
}
