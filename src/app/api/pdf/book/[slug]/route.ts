import { getViewer } from '@/lib/auth'
import { loadBook } from '@/pdf/load'
import { printBook } from '@/pdf/print'
import { sendPdf } from '@/pdf/send'

export const maxDuration = 60
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await getViewer())) return new Response('Please sign in to open this book.', { status: 401 })
  const { slug } = await params, b = await loadBook(slug, new URL(req.url).searchParams.has('draft'))
  if (!b) return new Response('Book not found', { status: 404 })
  return sendPdf(await printBook(b), slug, req)
}
