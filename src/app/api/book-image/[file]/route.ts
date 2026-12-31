import { getViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
/** Pictures inside guidebooks. Storage lets official members, leaders and headquarters open them. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!(await getViewer())) return new Response('Please sign in.', { status: 401 })
  if (!/^[0-9a-f-]{36}\.jpg$/.test(file)) return new Response('Not found', { status: 404 })
  const { data } = await (await db()).storage.from('book-images').download(file)
  if (!data) return new Response('Not found', { status: 404 })
  return new Response(data, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } })
}
