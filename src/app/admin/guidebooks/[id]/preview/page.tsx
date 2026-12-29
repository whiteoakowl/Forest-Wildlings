import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BookText } from '@/components/book'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import type { Chapter } from '@/site/book'
/** The draft as readers would see it, with a printed copy. */
export default async function PreviewBook({ params }: { params: Promise<{ id: string }> }) {
  await requirePerm('curriculum.manage'); const { id } = await params, s = await db()
  const [{ data: b }, { data: d }] = await Promise.all([s.from('guidebooks').select('slug, title, guidebook_sections(id, title, body, position)').eq('id', id).maybeSingle(), s.from('guidebook_drafts').select('data, waiting').eq('guidebook_id', id).maybeSingle()])
  if (!b) notFound()
  const list = d?.waiting ? d.data as unknown as Chapter[] : b.guidebook_sections.sort((x, y) => x.position - y.position)
  return <div className="fixed inset-0 z-50 overflow-auto bg-ivory"><p className="bg-clay text-white text-center p-2 font-bold">{d?.waiting ? 'This is your draft. Readers cannot see it.' : 'This is the book as it is now.'} <Link className="underline" href={`/admin/guidebooks/${id}/edit`}>Back to editing</Link></p>
    <div className="wrap py-10 grid gap-8 max-w-4xl!"><header className="flex flex-wrap items-end justify-between gap-4"><h1>{b.title}</h1><a className="btn btn-line" href={`/api/pdf/book/${b.slug}${d?.waiting ? '?draft' : ''}`} target="_blank">See it printed (PDF)</a></header>{list.map((c, i) => <section key={i} className="card grid gap-5"><h2>{c.title}</h2><BookText body={c.body} /></section>)}</div></div>
}
