'use server'
import { redirect } from 'next/navigation'
import { action, bool, explain, id, optional, text, z } from '@/lib/action'
import { resources, slugify } from '@/lib/resources'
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
    const x = raw[f.n], str = typeof x === 'string' ? x.trim() : ''
    if (f.req && !str) return { error: `Please fill in “${f.l}”.` }
    if (f.t === 'lines') v[f.n] = str.split('\n').map(t => t.trim()).filter(Boolean)
    else if (f.t === 'levels') v[f.n] = (Array.isArray(x) ? x : []).map(Number)
    else if (f.t === 'bool') v[f.n] = x === 'on'
    else if (f.t === 'num' || f.t === 'money' || f.from?.endsWith('categories')) { if (str && !Number.isFinite(Number(str))) return { error: `“${f.l}” must be a number.` }; v[f.n] = str ? f.t === 'money' ? Math.round(Number(str) * 100) : Number(str) : null }
    else if (f.t === 'image') { if (str) v[f.n] = str }
    else if (f.t === 'select' && f.opts && !Object.hasOwn(f.opts, str)) return { error: `Please choose “${f.l}”.` }
    else if (f.t === 'date' || f.n === 'reviewed_by') v[f.n] = str || null
    else v[f.n] = str
  }
  if (typeof v.color === 'string' && !/^#[0-9a-f]{6}$/i.test(v.color)) return { error: 'Color must look like #729872.' }
  if (r.table === 'guidebooks' && !v.reviewed_by !== !v.reviewed_on) return { error: 'Fill in both the reviewer and the date, or neither.' }
  if (r.table === 'guidebooks' && v.status === 'published') { const { count } = await s.from('guidebook_sections').select('id', { count: 'exact', head: true }).eq('guidebook_id', raw.row || '00000000-0000-0000-0000-000000000000'); if (!count) return { error: 'Add at least one chapter before publishing.' } }
  if (r.table === 'badges' && v.status === 'published') { const { count } = await s.from('badge_requirements').select('id', { count: 'exact', head: true }).eq('badge_id', raw.row || '00000000-0000-0000-0000-000000000000').eq('retired', false); if (!count) return { error: 'Add at least one requirement before publishing.' } }
  const t = (s as Any).from(r.table), pk = r.pk ?? 'id'
  if (raw.row) { const { data, error } = await t.update(v).eq(pk, raw.row).select(pk); return error ? { error: readable(error) } : data.length ? undefined : { error: no } }
  if (!r.create) return { error: no }
  if (r.slug) v.slug = `${slugify(String(v[r.name]))}`
  const { data, error } = await t.insert(v).select(pk).single()
  if (error) return { error: readable(error) }
  redirect(`/admin/${raw.resource}/${data[pk]}`)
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
export const moveSection = action(z.object({ id, by: z.coerce.number().int().min(-1).max(1) }), async (d, { s }) => {
  const { data: a } = await s.from('guidebook_sections').select('id, guidebook_id, position').eq('id', d.id).single()
  if (!a) return { error: no }
  const q = s.from('guidebook_sections').select('id, position').eq('guidebook_id', a.guidebook_id)
  const { data: b } = d.by < 0 ? await q.lt('position', a.position).order('position', { ascending: false }).limit(1) : await q.gt('position', a.position).order('position').limit(1)
  if (!b?.length) return
  for (const [x, p] of [[a.id, 30000], [b[0].id, a.position], [a.id, b[0].position]] as const) { const r = await s.from('guidebook_sections').update({ position: p }).eq('id', x); if (r.error) return r }
}, 'Moved')
export const deleteSection = action(z.object({ id, book: id }), async (d, { s }) => { const r = await s.from('guidebook_sections').delete().eq('id', d.id); if (r.error) return r; redirect(`/admin/guidebooks/${d.book}`) })
export const copyBook = action(z.object({ id }), async (d, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  const { data: b } = await s.from('guidebooks').select('*, guidebook_sections(position, kind, title, body)').eq('id', d.id).single()
  if (!b) return { error: no }
  const { data: n, error } = await s.from('guidebooks').insert({ slug: `${b.slug}-${Date.now().toString(36)}`, title: b.title, summary: b.summary, kind: b.kind, audience: b.audience, level_id: b.level_id, edition: `${b.edition}, revision`, status: 'draft' }).select('id').single()
  if (error) return { error: explain(error) }
  const r = await s.from('guidebook_sections').insert(b.guidebook_sections.map(x => ({ ...x, guidebook_id: n.id })))
  if (r.error) return r
  redirect(`/admin/guidebooks/${n.id}`)
})
export const saveRequirement = action(z.object({ id: orNone, badge: id, stage: z.enum(['discover', 'develop', 'master']), position: z.coerce.number().int().min(1).max(99), body: text(500, 3), retired: bool.default(false) }), async (d, { s, me }) => {
  if (!me.perms.has('curriculum.manage')) return { error: no }
  const row = { stage: d.stage, position: d.position, body: d.body, retired: d.retired }
  return d.id ? s.from('badge_requirements').update(row).eq('id', d.id) : s.from('badge_requirements').insert({ ...row, badge_id: d.badge })
}, 'Requirement saved')

export const reviewGroup = action(z.object({ id, approve: bool, note: optional(1000), screening: bool.default(false), region: orNone, kind: z.enum(['independent', 'managed']).default('independent') }), async (d, { s }) => s.rpc('review_group_application', { p_id: d.id, p_approve: d.approve, p_note: d.note, p_screening: d.screening, p_region: (d.region || null) as string, p_kind: d.kind }), 'Decision recorded')
export const reviewLeader = action(z.object({ id, status: z.enum(['approved', 'suspended', 'declined']), screening: bool.default(false), health: bool.default(false) }), async (d, { s }) => s.rpc('review_leader', { p_id: d.id, p_status: d.status, p_screening: d.screening, p_health: d.health }))
export const adminGroup = action(z.object({ id, status: z.enum(['active', 'suspended', 'closed']), region: orNone }), async (d, { s }) => s.rpc('set_group_admin', { p_group: d.id, p_status: d.status, p_region: (d.region || null) as string }))
export const grantRole = action(z.object({ email: z.email(), role: text(40), region: orNone }), async (d, { s, me }) => {
  if (!me.perms.has('roles.manage')) return { error: no }
  if ((d.role === 'regional_admin') !== !!d.region) return { error: d.region ? 'Only a regional administrator has a region.' : 'Choose a region for a regional administrator.' }
  // Looks up one address among sign-ins; the list itself is never shown.
  let user: string | undefined
  for (let page = 1; !user; page++) { const { data, error } = await adminDb().auth.admin.listUsers({ page, perPage: 1000 }); if (error) return { error: 'We could not look up that account.' }; user = data.users.find(u => u.email?.toLowerCase() === d.email.toLowerCase())?.id; if (data.users.length < 1000) break }
  if (!user) return { error: 'No account uses that email. Ask the person to register first.' }
  if (user === me.id) return { error: 'You cannot change your own roles.' }
  return s.from('role_assignments').insert({ user_id: user, role_key: d.role, region_id: d.region || null })
}, 'Role granted')
export const revokeRole = action(z.object({ id }), async (d, { s }) => { const { data, error } = await s.from('role_assignments').delete().eq('id', d.id).select('id'); return error ? { error } : data.length ? undefined : { error: 'You cannot change your own roles.' } }, 'Role removed')
export const saveSettings = action(z.object({ name: text(120), contact_email: z.union([z.email(), z.literal('')]).default(''), safeguarding_statement: text(4000, 20), shipping: z.coerce.number().min(0).max(500), group_registration_open: bool.default(false) }), async ({ shipping, ...d }, { s, me }) => me.perms.has('settings.manage') ? s.from('organization_settings').update({ ...d, contact_email: d.contact_email || null, shipping_cents: Math.round(shipping * 100) }).eq('id', true) : { error: no })
export const closeMessage = action(z.object({ id, status: z.enum(['open', 'closed', 'spam']) }), async (d, { s }) => s.from('contact_messages').update({ status: d.status }).eq('id', d.id), 'Done')
export const resolveReport = action(z.object({ id, resolution: text(2000, 3) }), async (d, { s, me }) => s.from('moderation_reports').update({ status: 'resolved', resolution: d.resolution, resolved_by: me.id, resolved_at: new Date().toISOString() }).eq('id', d.id), 'Resolved')
/** Permanent deletion, only for a request a guardian made. Orders and payments are kept without the child's name. */
export const eraseChild = action(z.object({ request: id, confirm: z.literal('DELETE', 'Type DELETE to confirm') }), async (d, { s, me }) => {
  if (!me.perms.has('safety.review')) return { error: no }
  const { data: q } = await s.from('data_requests').select('*').eq('id', d.request).eq('kind', 'delete').eq('status', 'open').maybeSingle()
  if (!q?.child_id) return { error: 'This request has already been handled.' }
  const a = adminDb(), { data: c } = await a.from('children').select('id, auth_user_id, family_id').eq('id', q.child_id).single()
  if (!c) return { error: 'This request has already been handled.' }
  const [{ data: own }, { data: docs }, { data: tagged }] = await Promise.all([a.storage.from('child-photos').list(c.id, { limit: 1000 }), a.from('service_submissions').select('id, document_path').eq('child_id', c.id), a.from('photo_children').select('photo_id, photos(path)').eq('child_id', c.id)])
  if (own?.length) await a.storage.from('child-photos').remove(own.map(o => `${c.id}/${o.name}`))
  const paths = docs?.flatMap(x => x.document_path ?? []) ?? []
  if (paths.length) await a.storage.from('service-docs').remove(paths)
  if (tagged?.length) { await a.storage.from('group-photos').remove(tagged.flatMap(t => t.photos?.path ?? [])); await a.from('photos').delete().in('id', tagged.map(t => t.photo_id)) }
  await a.from('service_submissions').delete().eq('child_id', c.id)
  await a.from('messages').delete().eq('author_child_id', c.id)
  const { error } = await a.from('children').delete().eq('id', c.id)
  if (error) return { error }
  if (c.auth_user_id) { const r = await a.auth.admin.deleteUser(c.auth_user_id); if (r.error) return { error: 'The record is deleted, but the sign-in could not be removed. Remove it in Supabase.' } }
  return a.from('data_requests').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', q.id)
}, 'The child’s record has been deleted')

const dollars = z.coerce.number().min(.5).max(5000)
export const saveVariant = action(z.object({ id: orNone, product: id, name: text(80), sku: text(60), price: dollars, stock: z.coerce.number().int().min(0).max(1e6), active: bool.default(false) }), async (d, { s, me }) => {
  if (!me.perms.has('shop.manage')) return { error: no }
  const row = { name: d.name, sku: d.sku, price_cents: Math.round(d.price * 100), stock: d.stock, active: d.active }
  return d.id ? s.from('product_variants').update(row).eq('id', d.id) : s.from('product_variants').insert({ ...row, product_id: d.product })
})
export const makePatches = action(z.object({ price: dollars, stock: z.coerce.number().int().min(0).max(1e6) }), async (d, { s, me }) => {
  if (!me.perms.has('shop.manage')) return { error: no }
  const [{ data: b }, { data: p }] = await Promise.all([s.from('badges').select('id, slug, name').eq('status', 'published'), s.from('products').select('badge_id').not('badge_id', 'is', null)]), have = new Set(p?.map(x => x.badge_id)), todo = (b ?? []).filter(x => !have.has(x.id))
  if (!todo.length) return { ok: 'Every badge already has a patch.' }
  const r = await s.from('products').insert(todo.map(x => ({ slug: `patch-${x.slug}`, name: `${x.name} patch`, description: `Embroidered patch for the ${x.name} badge.`, category_id: 2, badge_id: x.id, status: 'active' }))).select('id, slug')
  if (r.error) return r
  const v = await s.from('product_variants').insert(r.data.map(x => ({ product_id: x.id, sku: x.slug.toUpperCase(), price_cents: Math.round(d.price * 100), stock: d.stock })))
  return v.error ? v : { ok: `Made ${todo.length} patches.` }
})
export const orderStatus = action(z.object({ id, status: z.enum(['processing', 'shipped', 'delivered']), tracking: optional(200) }), async (d, { s }) => s.rpc('set_order_status', { p_order: d.id, p_status: d.status, p_tracking: d.tracking }), 'Order updated. The buyer has been told.')
export const scheduleAward = action(z.object({ app: id, at: z.iso.datetime('Choose a date and time') }), async (d, { s }) => s.rpc('schedule_award', { p_app: d.app, p_at: d.at }), 'Presentation scheduled')
export const reviewAward = action(z.object({ app: id, decision: z.enum(['award', 'return']), comments: text(4000, 10) }), async (d, { s }) => { const r = await s.rpc('review_award', { p_app: d.app, p_decision: d.decision, p_comments: d.comments }); return r.error ? r : { ok: r.data === 'awarded' ? 'The Forest Master Award has been granted.' : r.data === 'returned' ? 'Returned with your comments.' : 'Your vote is recorded. One more reviewer must agree.' } })
export const resolveError = action(z.object({ id }), async (d, { s }) => s.from('error_events').update({ resolved_at: new Date().toISOString() }).eq('id', d.id), 'Marked as fixed')
