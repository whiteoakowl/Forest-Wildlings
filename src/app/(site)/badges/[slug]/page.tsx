import Link from 'next/link'
import { Printer } from 'lucide-react'
import { notFound } from 'next/navigation'
import { BadgeCard, Patch } from '@/components/badge'
import { Card, List } from '@/components/ui'
import { db } from '@/lib/supabase/server'
import { getLevels } from '@/lib/content'
import { stages } from '@/lib/format'
type P = { params: Promise<{ slug: string }> }
const load = async (slug: string) => (await (await db()).from('badges').select('*, badge_categories(name, color), pillars(name), badge_requirements(id, stage, position, body, retired)').eq('slug', slug).maybeSingle()).data
export async function generateMetadata({ params }: P) { const b = await load((await params).slug); return b ? { title: `${b.name} Badge`, description: b.description } : {} }
export default async function BadgePage({ params }: P) {
  const b = await load((await params).slug)
  if (!b) notFound()
  const [levels, { data: related }] = await Promise.all([getLevels(), (await db()).from('badges').select('slug, name, motif, artwork_path, badge_categories(color)').eq('status', 'published').in('slug', b.related_slugs)])
  return <>{b.status === 'draft' && <p className="bg-clay text-white text-center p-2 font-bold">This badge is a draft. Only curriculum editors can see this page.</p>}<div className="bg-pale border-b border-soft"><div className="wrap py-10 flex flex-wrap items-center gap-8"><Patch motif={b.motif} color={b.badge_categories?.color} size={180} art={b.artwork_path} label={`${b.name} badge`} /><div className="grid gap-3 flex-1 min-w-[260px]"><h1>{b.name}</h1><p className="text-lg max-w-[60ch]">{b.description}</p><p className="flex flex-wrap gap-2"><Link className="tag bg-white!" href={`/badges?category=${b.category_id}`}>{b.badge_categories?.name}</Link><span className="tag bg-white!">{b.pillars?.name}</span><span className="tag bg-white!">Ages {b.min_age} to {b.max_age}</span>{levels.filter(l => b.level_ids.includes(l.id)).map(l => <Link key={l.id} className="tag tag-sand" href={`/levels/${l.slug}`}>{l.name}</Link>)}</p>{b.status === 'retired' && <p className="tag tag-clay w-fit">Retired. Earned badges remain on every record.</p>}</div></div></div>
    <div className="wrap band grid gap-10">
      <div className="grid gap-6 md:grid-cols-3">{Object.entries(stages).map(([k, t]) => <Card key={k} title={<span className="flex items-center gap-3"><Patch motif={b.motif} color={b.badge_categories?.color} size={52} stage={k} art={b.artwork_path} />{t}</span>}><List items={(b.badge_requirements ?? []).filter(r => r.stage === k && !r.retired).sort((x, y) => x.position - y.position).map(r => r.body)} /></Card>)}</div>
      <Card title={`Try it: a ${b.lesson_minutes}-minute lesson`} action={<a className="btn btn-sm btn-line" href={`/api/pdf/badge/${b.slug}`} target="_blank"><Printer size={16} aria-hidden />Printable badge sheet</a>}><ol className="list-decimal pl-6 grid gap-2 max-w-[75ch]">{b.lesson.map(x => <li key={x}>{x}.</li>)}</ol>{b.discussion && <p className="mt-4 font-serif text-lg">Talk about it: {b.discussion}</p>}</Card>
      <div className="grid gap-6 md:grid-cols-2"><Card title="What you will learn"><List items={b.objectives} /></Card><Card title="Activities to try"><List items={b.activities} /></Card><Card title="You will need"><List items={b.materials} /><p className="mt-4"><strong>Getting ready:</strong> {b.preparation}</p></Card><Card title="Showing what you know"><p>{b.assessment}</p><p className="mt-3"><strong>Leader approval:</strong> {b.approval_notes}</p><p className="mt-3"><strong>Patch:</strong> 2.5 inch round embroidered twill with a merrowed edge. Stars show the stage: one, two or three.</p><p className="mt-3"><strong>Keep going:</strong> {b.extensions.join(' ')}</p></Card></div>
      <section className="rounded-2xl border-2 border-terracotta bg-white p-6 grid gap-2"><h2 className="text-lg!">Safety</h2><p>{b.safety}</p><p className="muted">Badge work always happens with responsible adults. It is not professional certification.</p></section>
      {!!related?.length && <section className="grid gap-4"><h2>Goes well with</h2><div className="grid-badges">{related.map(r => <BadgeCard key={r.slug} b={r} />)}</div></section>}
    </div></>
}
