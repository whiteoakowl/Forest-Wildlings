'use server'
import { revalidatePath } from 'next/cache'
import { action, explain, id, z } from '@/lib/action'
import { getViewer } from '@/lib/auth'
import type { Json } from '@/lib/database.types'
import { db } from '@/lib/supabase/server'
import { bookProblems, fromEditor } from '@/site/book'
import type { Saved } from './pages'

/** Saves a book from the editor as a draft and, when asked, puts it in the book. The database checks permission again. */
export async function saveBook(input: { id: string; version: number; data: string; publish: boolean }): Promise<Saved> {
  const me = await getViewer()
  if (!me || me.needsTwoStep) return { error: 'Please sign in again. Open a new tab to do it, then come back here and save.' }
  if (!me.perms.has('curriculum.manage')) return { error: 'You do not have permission to do that.' }
  const ok = z.object({ id: z.uuid(), version: z.number().int().min(0), data: z.string().max(900000), publish: z.boolean() }).safeParse(input)
  if (!ok.success) return { error: 'This book is too large to save.' }
  let raw: unknown
  try { raw = JSON.parse(ok.data.data) } catch { return { error: 'This book could not be read.' } }
  const s = await db(), book = ok.data.id, { data: now } = await s.from('guidebook_sections').select('id, title, body, for_leaders').eq('guidebook_id', book).order('position')
  const chapters = fromEditor(raw, now ?? []), { data: version, error } = await s.rpc('save_book_draft', { p_book: book, p_version: ok.data.version, p_data: chapters as unknown as Json })
  if (error) return { error: explain(error) }
  if (!ok.data.publish) return { version }
  const wrong = bookProblems(chapters)
  if (wrong.length) return { version, problems: wrong }
  const { error: e } = await s.rpc('publish_book', { p_book: book, p_version: version })
  if (e) return { version, error: explain(e) }
  revalidatePath('/', 'layout')
  // New chapters now have their own records, so the editor opens the book again.
  return { version: version + 1, reload: chapters.some(c => !c.id) }
}
export const discardBook = action(z.object({ id }), async (v, { s, me }) => {
  const { data, error } = await s.from('guidebook_drafts').select('version').eq('guidebook_id', v.id).maybeSingle()
  if (error || !data) return { error: error ?? 'There is no draft.' }
  const r = await s.from('guidebook_drafts').update({ waiting: false, version: data.version + 1, updated_by: me.id }).eq('guidebook_id', v.id).eq('version', data.version).select('version')
  return { error: r.error ?? (r.data.length ? null : 'Someone else changed this book just now.') }
}, 'Draft thrown away')
