import { getViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
const types: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
/** Documents in badge booklets. The database decides who may read the booklet, and storage checks again. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, me = await getViewer()
  if (!me || me.needsTwoStep) return new Response('Please sign in.', { status: 401 })
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 })
  const s = await db(), { data: r } = await s.from('badge_requirements').select('file_path, file_name').eq('id', id).maybeSingle()
  if (!r?.file_path) return new Response('Not found', { status: 404 })
  const { data } = await s.storage.from('booklet-files').download(r.file_path)
  if (!data) return new Response('Not found', { status: 404 })
  const kind = r.file_path.split('.').pop()!, name = `${(r.file_name ?? 'document').replace(/\.[a-z0-9]{1,5}$/i, '')}.${kind}`
  return new Response(data, { headers: { 'Content-Type': types[kind], 'Content-Disposition': `${kind === 'docx' ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16)}`)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' } })
}
