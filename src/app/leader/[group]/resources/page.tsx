import Link from 'next/link'
import { Printer } from 'lucide-react'
import { Card, List, More, PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { bookKinds } from '@/lib/markup'
import { db } from '@/lib/supabase/server'
export default async function Resources({ params }: { params: Promise<{ group: string }> }) {
  const { group: g } = await requireGroup((await params).group), s = await db()
  const [{ data: books }, { data: acts }, levels] = await Promise.all([s.from('guidebooks').select('id, slug, title, kind, level_id').eq('status', 'published').order('title'), s.from('curriculum_activities').select('*').eq('status', 'published').in('level_id', g.level_ids).order('level_id').order('season'), getLevels()])
  const mine = (books ?? []).filter(b => !b.level_id || g.level_ids.includes(b.level_id))
  return <><PageHead title="Guidebooks and Resources" action={<div className="flex flex-wrap gap-2"><Link className="btn btn-line" href="/leader-resources">Leader Resources</Link><Link className="btn btn-line" href="/library">Whole library</Link></div>}>Everything for the levels in your group.</PageHead><div className="grid gap-6"><Card title="Books and printables"><div className="grid gap-6 md:grid-cols-2">{Object.entries(bookKinds).map(([k, t]) => { const l = mine.filter(b => b.kind === k); return l.length > 0 && <div key={k}><h3 className="mb-2">{t}</h3><ul className="grid gap-1">{l.map(b => <li key={b.id} className="flex items-center justify-between gap-2"><Link className="link" href={`/library/${b.slug}`}>{b.title}</Link><a className="btn btn-sm btn-line" href={`/api/pdf/book/${b.slug}`} target="_blank" aria-label={`Print ${b.title}`}><Printer size={16} aria-hidden /></a></li>)}</ul></div> })}</div></Card>
    <Card title="Lesson plans">{acts?.map(a => <More key={a.id} label={`${a.title} (${levels.find(l => l.id === a.level_id)?.name}, ${a.minutes} minutes)`}><div className="grid gap-3 max-w-prose"><p>{a.purpose}</p><h3>Objectives</h3><List items={a.objectives} /><h3>Materials</h3><List items={a.materials} /><h3>Prepare</h3><p>{a.preparation}</p><h3>Steps</h3><ol className="list-decimal pl-6 grid gap-1">{a.instructions.map(x => <li key={x}>{x}</li>)}</ol><p className="rounded-xl border border-terracotta p-3"><strong>Safety:</strong> {a.safety}</p><p><strong>Adapt:</strong> {a.differentiation}</p><p><strong>You will know it worked when:</strong> {a.completion}</p><List items={a.extensions} /></div></More>)}</Card></div></>
}
