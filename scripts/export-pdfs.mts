// Writes published books to a folder, for sending to a printer.
// Usage: npm run export:pdfs -- [folder] [slug-filter]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { createClient } from '@supabase/supabase-js'
import { BadgeBooklet, type PdfBadge } from '../src/pdf/book'
import { printBook } from '../src/pdf/print'
import { pictures as inside } from '../src/pdf/parts'
process.loadEnvFile('.env.local')
const [dir = 'exports', only = ''] = process.argv.slice(2)
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!)
mkdirSync(dir, { recursive: true })
const pictures = new Map<string, Promise<{ data: Buffer; format: 'jpg' } | null>>()
const art = (bucket: string, file?: string | null) => { if (!file) return null; if (!pictures.has(file)) pictures.set(file, s.storage.from(bucket).download(file).then(async ({ data, error }) => { if (error) throw error; return { data: Buffer.from(await data.arrayBuffer()), format: 'jpg' as const } })); return pictures.get(file)! }
inside.load = async name => (await art('book-images', name))!
const { data: books, error } = await s.from('guidebooks').select('*, levels(id, name, grades, color, motif, artwork_path), guidebook_sections(kind, title, body, position, for_leaders)').eq('status', 'published').order('slug')
if (error) throw error
const { data: all } = await s.from('badges').select('*, badge_categories(name, color), badge_requirements(position, body, retired, level_id, details, file_name)').eq('status', 'published').order('category_id').order('name')
const { data: levels } = await s.from('levels').select('*').order('id')
const badge = async (x: NonNullable<typeof all>[number], ids: number[]): Promise<PdfBadge> => ({ ...x, art: await art('catalog', x.artwork_path), color: x.badge_categories.color, category: x.badge_categories.name, minutes: x.lesson_minutes, levels: await Promise.all(levels!.filter(l => ids.includes(l.id)).map(async l => ({ ...l, art: await art('catalog', l.artwork_path) }))), reqs: x.badge_requirements.filter((r: { retired: boolean; level_id: number | null }) => !r.retired && (r.level_id == null || ids.includes(r.level_id))).sort((p: { position: number }, q: { position: number }) => p.position - q.position) })
for (const b of books!.filter(b => new RegExp(only || '.').test(b.slug))) {
  const badges = b.kind === 'guidebook' && b.levels ? await Promise.all(all!.filter(x => x.level_ids.includes(b.level_id)).map(x => badge(x, [b.level_id]))) : []
  const t = Date.now()
  const buf = await printBook({ ...b, cover: await art('book-images', b.cover_path), reviewed: b.reviewed_by ? `Reviewed by ${b.reviewed_by}, ${b.reviewed_on}.` : null, level: b.levels && { ...b.levels, art: await art('catalog', b.levels.artwork_path) }, sections: b.guidebook_sections.sort((x: { position: number }, y: { position: number }) => x.position - y.position), badges })
  writeFileSync(`${dir}/${b.slug}.pdf`, buf)
  console.log(b.slug, `${(Date.now() - t) / 1000}s`, `${Math.round(buf.length / 1024)} KB`)
}
for (const x of all!.filter(x => new RegExp(only || '.').test(`${x.slug}-badge-booklet`))) { writeFileSync(`${dir}/${x.slug}-badge-booklet.pdf`, await renderToBuffer(createElement(BadgeBooklet, { x: await badge(x, x.level_ids) }) as never)); console.log(`${x.slug}-badge-booklet`) }
