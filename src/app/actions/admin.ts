'use server'
import { redirect } from 'next/navigation'
import { action, bool, id, levelIds, optional, text, z } from '@/lib/action'
import { resources, slugify } from '@/lib/resources'
import { report } from '@/lib/report'
import { adminDb } from '@/lib/supabase/server'
const no = 'You do not have permission to do that.', orNone = z.union([id, z.literal('')]).default('')
// The shared editor works on tables chosen from a fixed list, so the generated types are set aside here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

export const saveRow = action(z.looseObject({ resource: z.string(), row: z.string().default('') }), async (raw, { s, me }) => {
  const r = Object.hasOwn(resources, raw.resource) ? resources[raw.resource] : null
  if (!r || !me.perms.has(r.perm)) return { error: no }
  const v: Record<string, unknown> = {}
  for (const f of r.fields) {
    if (f.once && raw.row) continue
    const x = raw[f.n], str = typeof x === 'string' ? x.trim() : ''
    if (f.req && !str) return { error: `Please fill in “${f.l}”.` }
    if (f.t === 'lines') v[f.n] = str.split('\n').map(t => t.trim()).filter(Boolean)
    else if (f.t === 'levels') v[f.n] = (Array.isArray(x) ? x : []).map(Number)
    else if (f.t === 'bool') v[f.n] = x === 'on'
    else if (f.t === 'num' || f.t === 'money' || f.from === 'levels' || f.from?.endsWith('categories')) { if (str && !Number.isFinite(Number(str))) return { error: `“${f.l}” must be a number.` }; v[f.n] = str ? f.t === 'money' ? Math.round(Number(str) * 100) : Number(str) : null }
    else if (f.t === 'image') { if (raw[`${f.n}_clear`] === 'on') v[f.n] = null; else if (str) v[f.n] = str }
    else if (f.t === 'select' && f.opts && !Object.hasOwn(f.opts, str)) return { error: `Please choose “${f.l}”.` }
    else if (f.t === 'date' || f.n === 'reviewed_by') v[f.n] = str || null
    else v[f.n] = str
  }
  if (typeof v.color === 'string' && !/^#[0-9a-f]{6}$/i.test(v.color)) return { error: 'Color must look like #729872.' }
  if (r.table === 'guidebooks' && !v.reviewed_by !== !v.reviewed_on) return { error: 'Fill in both the reviewer and the date, or neither.' }
  if (r.table === 'guidebooks' && v.status === 'published') { const { count } = await s.from('guidebook_sections').select('id', { count: 'exact', head: true }).eq('guidebook_id', raw.row || '00000000-0000-0000-0000-000000000000'); if (!count) return { error: 'Add at least one chapter before publishing.' } }
  if (r.table === 'badges' && v.status === 'published' && !(await hasSteps(s, raw.row))) return { error: needsSteps }
  const t = (s as Any).from(r.table), pk = r.pk ?? 'id'
  if (raw.row) { const { data, error } = await t.update(v).eq(pk, raw.row).select(pk); return error ? { error: readable(error) } : data.length ? undefined : { error: no } }
  if (!r.create) return { error: no }
  if (r.slug) v.slug = `${slugify(String(v[r.name]))}`
  const { data, error } = await t.insert(v).select(pk).single()
  if (error) return { error: readable(error) }
  redirect(`/admin/${raw.resource}/${data[pk]}`)
})
const needsSteps = 'Add at least one requirement before publishing.'
const hasSteps = async (s: Any, badge?: unknown) => !!(await s.from('badge_requirements').select('id', { count: 'exact', head: true }).eq('badge_id', badge || '00000000-0000-0000-0000-000000000000').eq('retired', false)).count
/** One press to show or hide a badge. The database checks permission again. */
export const showBadge = action(z.object({ id, to: z.enum(['draft', 'published']) }), async (v, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  if (v.to === 'published' && !(await hasSteps(s, v.id))) return { error: needsSteps }
  const { data, error } = await s.from('badges').update({ status: v.to }).eq('id', v.id).select('id')
  return error ? { error } : data.length ? { ok: v.to === 'published' ? 'Published' : 'Hidden' } : { error: no }
})
const readable = (e: { code?: string; message: string }) => e.code === '23514' || e.code === '22003' ? 'One of the numbers or choices is outside the allowed range.' : e.code === '23503' ? 'One of the choices no longer exists.' : e.code === '23502' ? 'Please fill in every required answer.' : e

export const restoreVersion = action(z.object({ version: z.string() }), async (d, { s, me }) => {
  const { data: v } = await s.from('content_versions').select('*').eq('id', d.version as never).maybeSingle()
  const r = v && Object.values(resources).find(x => x.table === v.table_name)
  if (!v || !me.perms.has(r?.perm ?? 'curriculum.manage')) return { error: no }
  const { _op, created_at, updated_at, ...row } = v.data as Record<string, unknown>; void _op; void created_at; void updated_at
  const pk = 'id' in row ? 'id' : 'key', t = (s as Any).from(v.table_name)
  const { data, error } = await t.update(row).eq(pk, row[pk]).select(pk)
  if (error) return { error: error.code === '23505' ? 'Another chapter now has that position. Move it first, then try again.' : readable(error) }
  if (data.length) return
  if (v.table_name !== 'guidebook_sections') return { error: no }
  const { data: last } = await s.from('guidebook_sections').select('position').eq('guidebook_id', String(row.guidebook_id)).order('position', { ascending: false }).limit(1)
  return t.insert({ ...row, position: (last?.[0]?.position ?? 0) + 1 })
}, 'That version is back. The one it replaced is kept in the history.')

export const saveSection = action(z.object({ id: orNone, book: id, title: text(140), body: text(60000, 3) }), async (d, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  if (d.id) return s.from('guidebook_sections').update({ title: d.title, body: d.body }).eq('id', d.id)
  const { data: last } = await s.from('guidebook_sections').select('position').eq('guidebook_id', d.book).order('position', { ascending: false }).limit(1)
  const r = await s.from('guidebook_sections').insert({ guidebook_id: d.book, title: d.title, body: d.body, kind: 'chapter', position: (last?.[0]?.position ?? 0) + 1 }).select('id').single()
  if (r.error) return r
  redirect(`/admin/guidebooks/${d.book}/${r.data.id}`)
}, 'Chapter saved')
export const moveSection = action(z.object({ id, by: z.coerce.number().int().min(-1).max(1) }), async (d, { s }) => s.rpc('move_section', { p_id: d.id, p_by: d.by }), 'Moved')
export const deleteSection = action(z.object({ id, book: id }), async (d, { s }) => { const r = await s.from('guidebook_sections').delete().eq('id', d.id).select('id'); if (r.error) return r; if (!r.data.length) return { error: no }; redirect(`/admin/guidebooks/${d.book}`) })
export const copyBook = action(z.object({ id }), async (d, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  const r = await s.rpc('copy_guidebook', { p_id: d.id })
  if (r.error) return r
  redirect(`/admin/guidebooks/${r.data}`)
})
/** One piece of a badge booklet: a requirement, activity, assignment or document, for every level or for one. */
export const saveTask = action(z.object({ id: orNone, badge: id, kind: z.enum(['requirement', 'activity', 'assignment', 'document']), level: z.union([z.literal(''), z.coerce.number().int()]).default(''), stage: z.enum(['discover', 'develop', 'master']), position: z.coerce.number().int().min(1).max(99), body: text(500, 3), details: optional(5000), file: z.union([z.literal(''), z.string().regex(/^[0-9a-f-]{36}\.(pdf|docx|jpg)$/)]).default(''), file_name: optional(200), file_clear: bool.default(false), retired: bool.default(false) }), async (d, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  const file = d.file ? { file_path: d.file, file_name: d.file_name || 'Document' } : d.file_clear ? { file_path: null, file_name: null } : {}
  if (d.kind === 'document' && !d.file && (!d.id || d.file_clear)) return { error: 'Please choose a file for this document.' }
  const row = { kind: d.kind, stage: d.stage, position: d.position, body: d.body, details: d.details, retired: d.retired, ...file }
  if (!d.id) return s.from('badge_requirements').insert({ ...row, level_id: d.level === '' ? null : d.level, badge_id: d.badge })
  const { data, error } = await s.from('badge_requirements').update(row).eq('id', d.id).select('id')
  return error ? { error: error.message.includes('document_has_file') ? 'A document needs a file. Choose another kind to take the file off.' : error } : data.length ? undefined : { error: no }
}, 'Booklet saved')
export const saveBadgeLevels = action(z.object({ badge: id, level_ids: levelIds }), async (d, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  if (!d.level_ids.length) return { error: 'Tick at least one level.' }
  const { data, error } = await s.from('badges').update({ level_ids: d.level_ids }).eq('id', d.badge).select('id')
  return error ? { error } : data.length ? undefined : { error: no }
}, 'Levels saved')

export const reviewGroup = action(z.object({ id, approve: bool, note: optional(1000), screening: bool.default(false), region: orNone, kind: z.enum(['independent', 'managed']).default('independent') }), async (d, { s }) => s.rpc('review_group_application', { p_id: d.id, p_approve: d.approve, p_note: d.note, p_screening: d.screening, p_region: (d.region || null) as string, p_kind: d.kind }), 'Decision recorded')
export const reviewLeader = action(z.object({ id, status: z.enum(['approved', 'suspended', 'declined']), screening: bool.default(false), health: bool.default(false) }), async (d, { s }) => s.rpc('review_leader', { p_id: d.id, p_status: d.status, p_screening: d.screening, p_health: d.health }))
export const adminGroup = action(z.object({ id, status: z.enum(['active', 'suspended', 'closed']), region: orNone }), async (d, { s }) => s.rpc('set_group_admin', { p_group: d.id, p_status: d.status, p_region: (d.region || null) as string }))
/** Looks up one address among sign-ins; the list itself is never shown. */
async function findUser(email: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await adminDb().auth.admin.listUsers({ page, perPage: 1000 })
    if (error) return { error: 'We could not look up that account.' }
    const user = data.users.find(u => u.email?.toLowerCase() === email.toLowerCase())?.id
    if (user) return { user }
    if (data.users.length < 1000) return { error: 'No account uses that email. Ask the person to register first.' }
  }
}
export const grantRole = action(z.object({ email: z.email(), role: text(40), region: orNone }), async (d, { s, me }) => {
  if (!me.perms.has('roles.manage')) return { error: no }
  if ((d.role === 'regional_admin') !== !!d.region) return { error: d.region ? 'Only a regional administrator has a region.' : 'Choose a region for a regional administrator.' }
  const { user, error } = await findUser(d.email)
  if (!user) return { error }
  if (user === me.id) return { error: 'You cannot change your own roles.' }
  return s.from('role_assignments').insert({ user_id: user, role_key: d.role, region_id: d.region || null })
}, 'Role granted')
export const switchOff = action(z.object({ email: z.email() }), async (d, { s, me }) => {
  if (!me.perms.has('roles.manage')) return { error: no }
  const { user, error } = await findUser(d.email)
  return user ? s.rpc('set_account_active', { p_user: user, p_active: false }) : { error }
}, 'Switched off. They are signed out everywhere, and their history is kept.')
export const switchOn = action(z.object({ user: id }), async (d, { s }) => s.rpc('set_account_active', { p_user: d.user, p_active: true }), 'Switched on. They can log in again.')
export const revokeRole = action(z.object({ id }), async (d, { s }) => { const { data, error } = await s.from('role_assignments').delete().eq('id', d.id).select('id'); return error ? { error } : data.length ? undefined : { error: 'You cannot change your own roles.' } }, 'Role removed')
export const saveSettings = action(z.object({ name: text(120), contact_email: z.union([z.email(), z.literal('')]).default(''), safeguarding_statement: text(4000, 20), shipping: z.coerce.number().min(0).max(500), group_registration_open: bool.default(false) }), async ({ shipping, ...d }, { s, me }) => me.perms.has('settings.manage') ? s.from('organization_settings').update({ ...d, contact_email: d.contact_email || null, shipping_cents: Math.round(shipping * 100) }).eq('id', true) : { error: no })
export const closeMessage = action(z.object({ id, status: z.enum(['open', 'closed', 'spam']) }), async (d, { s }) => s.from('contact_messages').update({ status: d.status }).eq('id', d.id), 'Done')
export const resolveReport = action(z.object({ id, resolution: text(2000, 3) }), async (d, { s, me }) => s.from('moderation_reports').update({ status: 'resolved', resolution: d.resolution, resolved_by: me.id, resolved_at: new Date().toISOString() }).eq('id', d.id), 'Resolved')
/** Permanent deletion, only for a request a guardian made. Orders and payments are kept without the child's name. */
export const eraseChild = action(z.object({ request: id, confirm: z.literal('DELETE', 'Type DELETE to confirm') }), async (d, { s, me }) => {
  if (!me.perms.has('safety.review') || !me.perms.has('records.delete')) return { error: no }
  const { data: q } = await s.from('data_requests').select('*').eq('id', d.request).eq('kind', 'delete').eq('status', 'open').maybeSingle()
  if (!q?.child_id) return { error: 'This request has already been handled.' }
  const a = adminDb(), c = q.child_id, all = await Promise.all([a.storage.from('child-photos').list(c, { limit: 1000 }), a.from('service_submissions').select('document_path').eq('child_id', c), a.from('photo_children').select('photos(path)').eq('child_id', c)]), [own, docs, tagged] = all
  const files = { 'child-photos': own.data?.map(o => `${c}/${o.name}`) ?? [], 'service-docs': docs.data?.flatMap(x => x.document_path ?? []) ?? [], 'group-photos': tagged.data?.flatMap(t => t.photos?.path ?? []) ?? [] }
  // Files first. If one cannot be removed the request stays open, and pressing the button again finishes the job.
  let stuck = all.find(r => r.error)?.error
  for (const [bucket, paths] of Object.entries(files)) if (paths.length && !stuck) stuck = (await a.storage.from(bucket).remove(paths)).error
  if (stuck) { await report('erase child', stuck); return { error: 'Some files could not be removed, so the record was kept. Please try again.' } }
  return s.rpc('erase_child', { p_request: q.id })
}, 'The child’s record has been deleted')

const dollars = z.coerce.number().min(.5).max(5000)
export const saveVariant = action(z.object({ id: orNone, product: id, name: text(80), sku: text(60), price: dollars, stock: z.coerce.number().int().min(0).max(1e6), active: bool.default(false) }), async (d, { s, me }) => {
  if (!me.perms.has('shop.manage')) return { error: no }
  const row = { name: d.name, sku: d.sku, price_cents: Math.round(d.price * 100), stock: d.stock, active: d.active }
  return d.id ? s.from('product_variants').update(row).eq('id', d.id) : s.from('product_variants').insert({ ...row, product_id: d.product })
})
export const makePatches = action(z.object({ price: dollars, stock: z.coerce.number().int().min(0).max(1e6) }), async (d, { s, me }) => {
  if (!me.perms.has('shop.manage')) return { error: no }
  const r = await s.rpc('make_patches', { p_price: Math.round(d.price * 100), p_stock: d.stock })
  return r.error ? r : { ok: r.data ? `Made ${r.data} patches.` : 'Every badge already has a patch.' }
})
export const orderStatus = action(z.object({ id, status: z.enum(['processing', 'shipped', 'delivered']), tracking: optional(200) }), async (d, { s }) => s.rpc('set_order_status', { p_order: d.id, p_status: d.status, p_tracking: d.tracking }), 'Order updated. The buyer has been told.')
export const scheduleAward = action(z.object({ app: id, at: z.iso.datetime('Choose a date and time') }), async (d, { s }) => s.rpc('schedule_award', { p_app: d.app, p_at: d.at }), 'Presentation scheduled')
export const reviewAward = action(z.object({ app: id, decision: z.enum(['award', 'return']), comments: text(4000, 10) }), async (d, { s }) => { const r = await s.rpc('review_award', { p_app: d.app, p_decision: d.decision, p_comments: d.comments }); return r.error ? r : { ok: r.data === 'awarded' ? 'The Forest Master Award has been granted.' : r.data === 'returned' ? 'Returned with your comments.' : 'Your vote is recorded. One more reviewer must agree.' } })
export const resolveError = action(z.object({ id }), async (d, { s }) => s.from('error_events').update({ resolved_at: new Date().toISOString() }).eq('id', d.id), 'Marked as fixed')
