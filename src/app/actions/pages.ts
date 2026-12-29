'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { action, explain, id, text, z } from '@/lib/action'
import { getViewer } from '@/lib/auth'
import type { Json } from '@/lib/database.types'
import { db } from '@/lib/supabase/server'
import { cleanPage, problems } from '@/site/clean'
import { blank, defaults } from '@/site/defaults'
import { reserved, type PageData } from '@/site/spec'

const json = (d: PageData) => d as unknown as Json
const no = 'You do not have permission to do that.'
export type Saved = { version?: number; error?: string; problems?: string[]; reload?: boolean }
/** Saves a draft from the editor and, when asked, puts it on the public site. The database checks the person's permission again. */
export async function savePage(input: { id: string; version: number; data: string; publish: boolean }): Promise<Saved> {
  const me = await getViewer()
  if (!me || me.needsTwoStep) return { error: 'Please sign in again. Open a new tab to do it, then come back here and save.' }
  if (!me.perms.has('pages.manage')) return { error: no }
  const ok = z.object({ id: z.uuid(), version: z.number().int().min(0), data: z.string().max(900000), publish: z.boolean() }).safeParse(input)
  if (!ok.success) return { error: 'This page is too large to save.' }
  const s = await db(), { data: page } = await s.from('site_pages').select('path').eq('id', ok.data.id).maybeSingle()
  if (!page) return { error: 'This page no longer exists.' }
  let raw: unknown
  try { raw = JSON.parse(ok.data.data) } catch { return { error: 'This page could not be read.' } }
  const d = cleanPage(raw, page.path), { data: version, error } = await s.rpc('save_page_draft', { p_page: ok.data.id, p_version: ok.data.version, p_data: json(d) })
  if (error) return { error: explain(error) }
  if (!ok.data.publish) return { version }
  const wrong = problems(d)
  if (wrong.length) return { version, problems: wrong }
  const { error: e } = await s.rpc('publish_page', { p_page: ok.data.id, p_version: version })
  if (e) return { version, error: explain(e) }
  revalidatePath('/', 'layout')
  return { version }
}
export const addPage = action(z.object({ title: text(80), address: z.string().trim().toLowerCase().transform(v => v.replace(/^\/+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).pipe(z.string().min(1, 'Please choose an address').max(50, 'Please choose a shorter address')) }), async (v, { s, me }) => {
  if (!me.perms.has('pages.manage')) return { error: no }
  if (reserved.includes(v.address)) return { error: 'The site already uses that address. Please choose another.' }
  const { data, error } = await s.from('site_pages').insert({ path: `/${v.address}` }).select('id').single()
  if (error) return { error: error.code === '23505' ? 'There is already a page at that address.' : error }
  const { error: e } = await s.rpc('save_page_draft', { p_page: data.id, p_version: 0, p_data: json(blank(v.title)) })
  if (e) return { error: e }
  redirect(`/admin/pages/${data.id}`)
})
export const restorePage = action(z.object({ version: z.coerce.number().int() }), async (v, { s }) => {
  const { data, error } = await s.rpc('restore_page_version', { p_version: v.version })
  if (error) return { error }
  redirect(`/admin/pages/${data}`)
})
/** Puts the design the site came with into the editor. Visitors see no change until it is published. */
export const originalPage = action(z.object({ id }), async (v, { s }) => {
  const [{ data: page }, { data: draft }] = await Promise.all([s.from('site_pages').select('path').eq('id', v.id).maybeSingle(), s.from('site_page_drafts').select('version').eq('page_id', v.id).maybeSingle()])
  if (!page || !defaults[page.path]) return { error: 'This page has no original design.' }
  const { error } = await s.rpc('save_page_draft', { p_page: v.id, p_version: draft?.version ?? 0, p_data: json(defaults[page.path]) })
  if (error) return { error }
  redirect(`/admin/pages/${v.id}`)
})
export const hidePage = action(z.object({ id }), async (v, { s }) => {
  const { data, error } = await s.from('site_pages').update({ data: null, live_version: 0, published_at: null, menu: 'none' }).eq('id', v.id).eq('builtin', false).select('id')
  return { error: error ?? (data?.length ? null : no) }
}, 'Taken off the public site')
export const deletePage = action(z.object({ id }), async (v, { s }) => {
  const { data, error } = await s.from('site_pages').delete().eq('id', v.id).eq('builtin', false).select('id')
  if (error || !data?.length) return { error: error ?? no }
  redirect('/admin/pages')
})
