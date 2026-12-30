import 'server-only'
import { cache } from 'react'
import { db } from '@/lib/supabase/server'
import { day } from '@/lib/format'
import { report } from '@/lib/report'
import type { PdfBadge, PdfBook } from './book'
import type { Art } from './parts'

/** An uploaded picture for print. If it cannot be read, the book is still made, with our drawing in its place. */
export async function art(bucket: 'catalog' | 'book-images', file?: string | null): Promise<Art> {
  if (!file) return null
  try {
    if (bucket === 'catalog') { const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalog/${file}`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`Picture ${r.status}`); return { data: Buffer.from(await r.arrayBuffer()), format: 'jpg' } }
    const { data, error } = await (await db()).storage.from(bucket).download(file)
    if (error) throw error
    return { data: Buffer.from(await data.arrayBuffer()), format: 'jpg' }
  } catch (e) { await report('picture in print', e); return null }
}
const cols = 'slug, name, motif, artwork_path, description, safety, materials, lesson, lesson_minutes, discussion, badge_categories(name, color), badge_requirements(stage, position, body, retired, level_id, details, file_name)' as const
type Row = { artwork_path: string | null; slug: string; name: string; motif: string; description: string; safety: string; materials: string[]; lesson: string[]; lesson_minutes: number; discussion: string; badge_categories: { name: string; color: string } | null; badge_requirements: { stage: string; position: number; body: string; retired: boolean; level_id: number | null; details: string; file_name: string | null }[] }
/** The work for every level, and for one level when it is named. */
const shape = async (b: Row, level?: number | null): Promise<PdfBadge> => ({ art: await art('catalog', b.artwork_path), slug: b.slug, name: b.name, motif: b.motif, color: b.badge_categories?.color ?? '#729872', category: b.badge_categories?.name ?? '', description: b.description, safety: b.safety, minutes: b.lesson_minutes, lesson: b.lesson, materials: b.materials, discussion: b.discussion, reqs: b.badge_requirements.filter(r => !r.retired && (r.level_id == null || r.level_id === level)).sort((x, y) => x.position - y.position) })

/** Reads as the signed-in person, so the database decides who may open which book. */
export const loadBook = cache(async (slug: string, draft = false): Promise<PdfBook | null> => {
  const s = await db()
  const { data: b } = await s.from('guidebooks').select('*, levels(id, name, grades, color, motif, artwork_path), guidebook_sections(kind, title, body, position)').eq('slug', slug).maybeSingle()
  if (!b) return null
  if (draft) { // only people who may edit books can read this
    const { data: d } = await s.from('guidebook_drafts').select('data').eq('guidebook_id', b.id).maybeSingle()
    if (!d) return null
    b.guidebook_sections = (d.data as { title: string; body: string }[]).map((x, position) => ({ kind: b.guidebook_sections.find(o => o.title === x.title)?.kind ?? 'chapter', title: x.title, body: x.body, position }))
  }
  if (!b.guidebook_sections.length) return null
  let badges: PdfBadge[] = []
  if (b.level_id && (b.kind === 'guidebook' || b.kind === 'badge_workbook')) {
    const { data } = await s.from('badges').select(cols).eq('status', 'published').contains('level_ids', [b.level_id]).order('category_id').order('name')
    badges = await Promise.all((data ?? []).map(x => shape(x, b.level_id)))
  }
  const [cover, mascot] = await Promise.all([art('book-images', b.cover_path), art('catalog', b.levels?.artwork_path)])
  return { cover, title: b.title, summary: b.summary, kind: b.kind, edition: b.edition, reviewed: b.reviewed_by && b.reviewed_on ? `Reviewed by ${b.reviewed_by}, ${day(b.reviewed_on)}.` : null, level: b.levels && { ...b.levels, art: mascot }, sections: b.guidebook_sections.sort((x, y) => x.position - y.position), badges }
})
export async function loadBadge(slug: string, level?: number) {
  const { data } = await (await db()).from('badges').select(cols).eq('slug', slug).maybeSingle()
  return data ? shape(data, level) : null
}
