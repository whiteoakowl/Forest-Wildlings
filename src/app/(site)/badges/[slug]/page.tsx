import Link from 'next/link'
import { Printer } from 'lucide-react'
import { notFound } from 'next/navigation'
import { BadgeCard, Emblem, Patch } from '@/components/badge'
import { TaskExtra, taskKinds } from '@/components/task'
import { Card, List } from '@/components/ui'
import { getViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { badgeAges, getAllLevels } from '@/lib/content'
type Piece = { id: string; kind: string; body: string; details: string; file_path: string | null; file_name: string | null }
const Work = ({ list }: { list: Piece[] }) => list.length ? <ul className="ticks">{list.map(r => <li key={r.id}>{r.kind !== 'requirement' && <span className="tag mr-2">{taskKinds[r.kind]}</span>}{r.body}<TaskExtra t={r} /></li>)}</ul> : <p className="muted">The work for this level is being written.</p>
type P = { params: Promise<{ slug: string }> }
const load = async (slug: string) => (await (await db()).from('badges').select('*, badge_categories(name, color), pillars(name), badge_requirements(id, position, body, retired, kind, level_id, details, file_path, file_name)').eq('slug', slug).maybeSingle()).data
export async function generateMetadata({ params }: P) { const b = await load((await params).slug); return b ? { title: `${b.name} Badge`, description: b.description } : {} }
export default async function BadgePage({ params }: P) {
  const b = await load((await params).slug)
  if (!b) notFound()
  const [me, levels, { data: related }] = await Promise.all([getViewer(), getAllLevels(), (await db()).from('badges').select('slug, name, motif, artwork_path, badge_categories(color)').eq('status', 'published').in('slug', b.related_slugs)])
  const mine = me?.isChild ? me.child?.level_id : undefined, work = b.badge_requirements.filter(r => !r.retired).sort((x, y) => x.position - y.position)
  const open = levels.filter(l => b.level_ids.includes(l.id)), shared = work.filter(r => r.level_id == null)
  return <>{b.status === 'draft' && <p className="bg-clay text-white text-center p-2 font-bold">This badge is a draft. Only curriculum editors can see this page.</p>}<div className="bg-pale border-b border-soft"><div className="wrap py-10 flex flex-wrap items-center gap-8"><Patch motif={b.motif} color={b.badge_categories?.color} size={180} art={b.artwork_path} label={`${b.name} badge`} /><div className="grid gap-3 flex-1 min-w-[260px]"><h1>{b.name}</h1><p className="text-lg max-w-[60ch]">{b.description}</p><p className="flex flex-wrap gap-2"><Link className="tag bg-white!" href={`/badges?category=${b.category_id}`}>{b.badge_categories?.name}</Link><span className="tag bg-white!">{b.pillars?.name}</span><span className="tag bg-white!">{badgeAges(b)}</span>{levels.filter(l => b.level_ids.includes(l.id)).map(l => <Link key={l.id} className="tag tag-sand" href={`/levels/${l.slug}`}>{l.name}</Link>)}</p>{b.status === 'retired' && <p className="tag tag-clay w-fit">Retired. Earned badges remain on every record.</p>}</div></div></div>
    <div className="wrap band grid gap-10">
      <section className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2>The work for each level</h2><a className="btn" href={`/api/pdf/badge/${b.slug}`} target="_blank"><Printer size={18} aria-hidden />Print the {b.name} booklet</a></div>
        <p className="max-w-[70ch]">Do the work for your own level to earn this badge. When you move up a level, you can come back and earn it again.</p>
        {shared.length > 0 && <Card title="For every level"><Work list={shared} /></Card>}
        <div className="grid gap-6 lg:grid-cols-2">{open.map(l => <Card key={l.id} title={<span className="flex items-center gap-3"><Emblem motif={l.motif} color={l.color} art={l.artwork_path} size={60} /><span>{l.name}<span className="block text-sm muted font-sans font-normal">{l.grades}{l.id === mine && '. This is your level.'}</span></span></span>}>{l.audience === 'adult' && <p className="muted mb-3">For adults. Do this work for yourself, and sign your own page in the booklet.</p>}<Work list={work.filter(r => r.level_id === l.id)} /><p className="mt-4"><a className="link" href={`/api/pdf/badge/${b.slug}?level=${l.id}`} target="_blank">Print only the {l.name} pages</a></p></Card>)}</div></section>
      <Card title={`Try it: a ${b.lesson_minutes}-minute lesson`} ><ol className="list-decimal pl-6 grid gap-2 max-w-[75ch]">{b.lesson.map(x => <li key={x}>{x}.</li>)}</ol><p className="muted mt-4">Some steps suit older children. With little ones, use the work for their own level.</p>{b.discussion && <p className="mt-4 font-serif text-lg">Talk about it: {b.discussion}</p>}</Card>
      <div className="grid gap-6 md:grid-cols-2"><Card title="What you will learn"><List items={b.objectives} /></Card><Card title="Activities to try"><List items={b.activities} /></Card><Card title="You will need"><List items={b.materials} /><p className="mt-4"><strong>Getting ready:</strong> {b.preparation}</p></Card><Card title="Showing what you know"><p>{b.assessment}</p><p className="mt-3"><strong>Leader approval:</strong> {b.approval_notes}</p><p className="mt-3"><strong>Patch:</strong> 2.5 inch round embroidered twill with a merrowed edge. The certificate names the level it was earned at.</p><p className="mt-3"><strong>Keep going:</strong> {b.extensions.join(' ')}</p></Card></div>
      <section className="rounded-2xl border-2 border-terracotta bg-white p-6 grid gap-2"><h2 className="text-lg!">Safety</h2><p>{b.safety}</p><p className="muted">Badge work always happens with responsible adults. It is not professional certification.</p></section>
      {!!related?.length && <section className="grid gap-4"><h2>Goes well with</h2><div className="grid-badges">{related.map(r => <BadgeCard key={r.slug} b={r} />)}</div></section>}
    </div></>
}
