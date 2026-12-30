import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { db } from '@/lib/supabase/server'
import { day } from '@/lib/format'
import { CertificatePdf } from '@/pdf/book'
import { art } from '@/pdf/load'
import { sendPdf } from '@/pdf/send'
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 })
  const s = await db()
  const { data: c } = await s.from('certificates').select('*, children(first_name, last_name)').eq('id', id).maybeSingle()
  if (!c?.children) return new Response('Certificate not found', { status: 404 })
  let motif = c.kind === 'service' ? 'handheart:gold' : 'grove:green', color = c.kind === 'service' ? '#B07D2E' : '#3F6B52'
  let picture: string | null = null
  if (c.kind === 'badge') {
    const { data: b } = await s.from('badges').select('motif, artwork_path, badge_categories(color)').eq('name', c.title).maybeSingle()
    if (b) { motif = b.motif; picture = b.artwork_path; color = b.badge_categories?.color ?? color }
  } else if (c.kind === 'level') {
    const { data: l } = await s.from('levels').select('motif, color, artwork_path').eq('name', c.title).maybeSingle()
    if (l) ({ motif, color, artwork_path: picture } = l)
  }
  const x = { kind: c.kind, title: c.title, detail: c.detail ?? '', name: `${c.children.first_name} ${c.children.last_name}`.trim(), date: day(c.issued_on), number: c.number, motif, color, art: await art('catalog', picture) }
  return sendPdf(await renderToBuffer(createElement(CertificatePdf, { x }) as never), `certificate-${c.number.toLowerCase()}`, req)
}
