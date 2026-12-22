import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { loadBadge } from '@/pdf/load'
import { BadgeSheet } from '@/pdf/book'
import { sendPdf } from '@/pdf/send'
// Badge pages are public, so their sheets are too.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, x = await loadBadge(slug)
  if (!x) return new Response('Badge not found', { status: 404 })
  return sendPdf(await renderToBuffer(createElement(BadgeSheet, { x }) as never), `${slug}-badge`, req)
}
