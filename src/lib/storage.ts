import 'server-only'
import { db } from '@/lib/supabase/server'
/** Short-lived links to private files. Storage rules decide who gets one. */
export async function signed(bucket: 'group-photos' | 'child-photos' | 'service-docs', paths: string[]) {
  if (!paths.length) return {} as Record<string, string>
  const { data } = await (await db()).storage.from(bucket).createSignedUrls(paths, 3600)
  return Object.fromEntries((data ?? []).flatMap(d => d.signedUrl && d.path ? [[d.path, d.signedUrl]] : []))
}
