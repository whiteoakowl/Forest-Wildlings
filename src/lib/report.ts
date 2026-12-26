import 'server-only'
import { createHash } from 'node:crypto'
import { adminDb } from '@/lib/supabase/server'
/** Takes out anything that could point to a person, so error records are safe to read and keep. */
export const scrub = (s: string) => s.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, '[id]').replace(/eyJ[\w-]+\.[\w-]+\.[\w-]*|(sk|rk|whsec|sb_secret)_\w+/g, '[secret]').replace(/(["'(=])[^"'()=]{25,}(["')])/g, '$1…$2').replace(/\d{5,}/g, '[number]').slice(0, 500)
/** Records a problem for headquarters (Admin > Site Health) and in the hosting log. Never throws. */
export async function report(source: string, e: unknown, path = '') {
  const message = scrub(e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e)), where = scrub(path.split('?')[0])
  console.error(`[${source}]`, message, where)
  try { await adminDb().rpc('record_error', { p_fingerprint: createHash('sha256').update(`${source}|${message}`).digest('hex'), p_source: source, p_message: message, p_path: where }) } catch {}
}
