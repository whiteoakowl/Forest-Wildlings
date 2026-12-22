// Writes published books to a folder, for sending to a printer.
// Usage: npm run export:pdfs -- [folder] [slug-filter]
import { mkdirSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { createClient } from '@supabase/supabase-js'
import { BookPdf, type PdfBadge } from '../src/pdf/book'
process.loadEnvFile('.env.local')
const [dir = 'exports', only = ''] = process.argv.slice(2)
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!)
mkdirSync(dir, { recursive: true })
const { data: books, error } = await s.from('guidebooks').select('*, levels(id, name, grades, color, motif), guidebook_sections(kind, title, body, position)').eq('status', 'published').order('slug')
if (error) throw error
const { data: all } = await s.from('badges').select('*, badge_categories(name, color), badge_requirements(stage, position, body, retired)').eq('status', 'published').order('category_id').order('name')
for (const b of books!.filter(b => new RegExp(only || '.').test(b.slug))) {
  const badges: PdfBadge[] = ['guidebook', 'badge_workbook'].includes(b.kind) ? all!.filter(x => x.level_ids.includes(b.level_id)).map(x => ({ ...x, color: x.badge_categories.color, category: x.badge_categories.name, minutes: x.lesson_minutes, reqs: x.badge_requirements.filter((r: { retired: boolean }) => !r.retired).sort((p: { position: number }, q: { position: number }) => p.position - q.position) })) : []
  const t = Date.now()
  const buf = await renderToBuffer(createElement(BookPdf, { b: { ...b, reviewed: b.reviewed_by ? `Reviewed by ${b.reviewed_by}, ${b.reviewed_on}.` : null, level: b.levels, sections: b.guidebook_sections.sort((x: { position: number }, y: { position: number }) => x.position - y.position), badges } }) as never)
  writeFileSync(`${dir}/${b.slug}.pdf`, buf)
  console.log(b.slug, `${(Date.now() - t) / 1000}s`, `${Math.round(buf.length / 1024)} KB`)
}
