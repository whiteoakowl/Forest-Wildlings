import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { loadBadge } from '@/pdf/load'
import { BadgeBooklet } from '@/pdf/book'
import { sendPdf } from '@/pdf/send'
// Badge pages are public, so their booklets are too. The database leaves out members' work for visitors.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, level = Number(new URL(req.url).searchParams.get('level')) || undefined, x = await loadBadge(slug, level)
  if (!x) return new Response('Badge not found', { status: 404 })
  return sendPdf(await renderToBuffer(createElement(BadgeBooklet, { x }) as never), `${slug}-badge-booklet`, req)
}
