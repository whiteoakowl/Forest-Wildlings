// Writes published books to a folder, for sending to a printer.
// Usage: npm run export:pdfs -- [folder] [slug-filter]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { createClient } from '@supabase/supabase-js'
import { BookPdf, type PdfBadge } from '../src/pdf/book'
import { pictures as inside } from '../src/pdf/parts'
process.loadEnvFile('.env.local')
const [dir = 'exports', only = ''] = process.argv.slice(2)
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!)
mkdirSync(dir, { recursive: true })
const pictures = new Map<string, Promise<{ data: Buffer; format: 'jpg' } | null>>()
const art = (bucket: string, file?: string | null) => { if (!file) return null; if (!pictures.has(file)) pictures.set(file, s.storage.from(bucket).download(file).then(async ({ data, error }) => { if (error) throw error; return { data: Buffer.from(await data.arrayBuffer()), format: 'jpg' as const } })); return pictures.get(file)! }
inside.load = async name => (await art('book-images', name))!
const { data: books, error } = await s.from('guidebooks').select('*, levels(id, name, grades, color, motif, artwork_path), guidebook_sections(kind, title, body, position)').eq('status', 'published').order('slug')
if (error) throw error
const { data: all } = await s.from('badges').select('*, badge_categories(name, color), badge_requirements(stage, position, body, retired)').eq('status', 'published').order('category_id').order('name')
for (const b of books!.filter(b => new RegExp(only || '.').test(b.slug))) {
  const badges: PdfBadge[] = ['guidebook', 'badge_workbook'].includes(b.kind) ? await Promise.all(all!.filter(x => x.level_ids.includes(b.level_id)).map(async x => ({ ...x, art: await art('catalog', x.artwork_path), color: x.badge_categories.color, category: x.badge_categories.name, minutes: x.lesson_minutes, reqs: x.badge_requirements.filter((r: { retired: boolean }) => !r.retired).sort((p: { position: number }, q: { position: number }) => p.position - q.position) }))) : []
  const t = Date.now()
  const buf = await renderToBuffer(createElement(BookPdf, { b: { ...b, cover: await art('book-images', b.cover_path), reviewed: b.reviewed_by ? `Reviewed by ${b.reviewed_by}, ${b.reviewed_on}.` : null, level: b.levels && { ...b.levels, art: await art('catalog', b.levels.artwork_path) }, sections: b.guidebook_sections.sort((x: { position: number }, y: { position: number }) => x.position - y.position), badges } }) as never)
  writeFileSync(`${dir}/${b.slug}.pdf`, buf)
  console.log(b.slug, `${(Date.now() - t) / 1000}s`, `${Math.round(buf.length / 1024)} KB`)
}
