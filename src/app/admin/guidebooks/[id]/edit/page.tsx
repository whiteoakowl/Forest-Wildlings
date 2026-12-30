import { notFound } from 'next/navigation'
import { BookEditor } from '@/components/book-editor'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { toEditor, type Chapter } from '@/site/book'
export default async function EditBook({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePerm('curriculum.manage'), { id } = await params, s = await db()
  const [{ data: b }, { data: d }] = await Promise.all([s.from('guidebooks').select('title, status, levels(color), guidebook_sections(id, title, body, position, for_leaders)').eq('id', id).maybeSingle(), s.from('guidebook_drafts').select('data, version, waiting').eq('guidebook_id', id).maybeSingle()])
  if (!b) notFound()
  const now: Chapter[] = d?.waiting ? (d.data as unknown as Chapter[]).map(c => ({ ...c, leaders: c.leaders ?? b.guidebook_sections.find(x => x.id === c.id)?.for_leaders })) : b.guidebook_sections.sort((x, y) => x.position - y.position).map(x => ({ ...x, leaders: x.for_leaders }))
  return <BookEditor id={id} name={b.title} version={d?.version ?? 0} data={toEditor(now)} color={b.levels?.color ?? '#729872'} canDelete={me.perms.has('records.delete')} live={b.status === 'published'} />
}
