'use server'
import { redirect } from 'next/navigation'
import { action, bool, date, explain, id, optional, text, z } from '@/lib/action'
import { childEmail, consentKinds, POLICY, serviceKinds } from '@/lib/format'
import { adminDb, visitorDb } from '@/lib/supabase/server'
import { NOT_HUMAN, slot, SLOW_DOWN } from '@/lib/guard'
const password = z.string().min(10, 'Use at least 10 characters').max(72)
const keys = (o: object) => z.enum(Object.keys(o) as [string, ...string[]])

export const createFamily = action(z.object({ name: text(120) }), async (d, { s }) => { const r = await s.rpc('create_family', { p_name: d.name }); if (r.error) return r; redirect('/family/children/new') })
export const joinFamily = action(z.object({ token: id, relationship: text(60) }), async (d, { s }) => { const r = await s.rpc('join_family', { p_token: d.token, p_relationship: d.relationship }); if (r.error) return r; redirect('/family') })
export const inviteGuardian = action(z.object({}), async (_, { s, me }) => me.familyId ? s.from('family_invitations').insert({ family_id: me.familyId }) : { error: 'Create your family first.' }, 'Invitation made. Copy the link and send it.')
export const cancelGuardianInvite = action(z.object({ token: id }), async (d, { s }) => s.from('family_invitations').delete().eq('token', d.token), 'Invitation cancelled')
export const renameFamily = action(z.object({ name: text(120) }), async (d, { s, me }) => s.from('families').update({ name: d.name }).eq('id', me.familyId!))
export const saveProfile = action(z.object({ full_name: text(120, 2), phone: optional(40) }), async (d, { s, me }) => s.from('profiles').update(d).eq('id', me.id))
export const changePassword = action(z.object({ current: z.string().min(1, 'Enter your current password'), password, 'cf-turnstile-response': z.string().optional() }), async (d, { s, me }) => {
  if (me.isChild) return { error: 'Please ask your parent to change your password.' }
  if (!await slot('password', me.id, 8, 15)) return { error: SLOW_DOWN }
  // Checked with a separate client, so this session keeps its second step.
  const probe = await visitorDb().auth.signInWithPassword({ email: me.email, password: d.current, options: { captchaToken: d['cf-turnstile-response'] } })
  if (probe.error) return { error: probe.error.code === 'captcha_failed' ? NOT_HUMAN : 'Your current password is not right.' }
  if ((await s.auth.updateUser({ password: d.password })).error) return { error: 'Please choose a different, stronger password.' }
  await s.auth.signOut({ scope: 'others' })
}, 'Password changed')

export const addChild = action(z.object({ first: text(60), last: optional(60), birth: date, grade: optional(40), level: z.coerce.number().int().min(1).max(7), consent: bool.refine(Boolean, 'We need your permission to keep your child’s record') }), async (d, { s, me }) => {
  if (!me.familyId) return { error: 'Create your family first.' }
  const r = await s.rpc('add_child', { p_family: me.familyId, p_first: d.first, p_last: d.last, p_birth: d.birth, p_grade: d.grade, p_level: d.level, p_policy: POLICY })
  if (r.error) return r
  redirect(`/family/children/${r.data}`)
})
export const saveChild = action(z.object({ child: id, first_name: text(60), last_name: optional(60), birth_date: date, grade: optional(40), photo_path: optional(200) }), async ({ child, photo_path, ...d }, { s }) => s.from('children').update({ ...d, ...(photo_path && { photo_path }) }).eq('id', child))
export const saveHealth = action(z.object({ child_id: id, allergies: optional(2000), medical_notes: optional(4000), share_with_leaders: bool.default(false) }), async (d, { s }) => s.from('child_health').upsert(d))
export const addContact = action(z.object({ child_id: id, name: text(120), relationship: text(60), phone: text(40, 7) }), async (d, { s }) => s.from('emergency_contacts').insert(d), 'Contact added')
export const removeContact = action(z.object({ contact: id }), async (d, { s }) => s.from('emergency_contacts').delete().eq('id', d.contact), 'Removed')
export const setConsent = action(z.object({ child: id, kind: keys(consentKinds), granted: bool }), async (d, { s }) => {
  const r = await s.rpc('set_consent', { p_child: d.child, p_kind: d.kind, p_granted: d.granted, p_policy: POLICY })
  if (r.error) return r
  if (d.kind === 'child_account') {
    const { data } = await s.from('children').select('auth_user_id').eq('id', d.child).single()
    if (data?.auth_user_id) await adminDb().auth.admin.updateUserById(data.auth_user_id, { ban_duration: d.granted ? 'none' : '876000h' })
  }
}, 'Permission updated')
/** Only a guardian may create or reset a child's sign-in, and only while consent for it stands. */
export const childLogin = action(z.object({ child: id, username: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_-]{2,29}$/, 'Use 3 to 30 letters or numbers, starting with a letter'), password }), async (d, { s, me }) => {
  const [{ data: c }, { data: consent }] = await Promise.all([
    s.from('children').select('id, first_name, auth_user_id, family_id').eq('id', d.child).maybeSingle(),
    s.from('consent_records').select('id').eq('child_id', d.child).eq('kind', 'child_account').is('revoked_at', null).limit(1)])
  if (!c || c.family_id !== me.familyId) return { error: 'That child is not in your family.' }
  if (!consent?.length) return { error: 'Turn on “Own sign-in” under Permissions first.' }
  const a = adminDb()
  if (c.auth_user_id) {
    const { error } = await a.auth.admin.updateUserById(c.auth_user_id, { password: d.password, email: childEmail(d.username), email_confirm: true, ban_duration: 'none' })
    if (error) return { error: error.code === 'email_exists' ? 'That username is taken.' : 'Please choose a stronger password.' }
    return a.from('children').update({ username: d.username }).eq('id', c.id)
  }
  const { data, error } = await a.auth.admin.createUser({ email: childEmail(d.username), password: d.password, email_confirm: true, app_metadata: { kind: 'child' }, user_metadata: { full_name: c.first_name } })
  if (error) return { error: error.code === 'email_exists' ? 'That username is taken.' : 'Please choose a stronger password.' }
  const { data: made } = await a.from('profiles').select('kind').eq('id', data.user.id).single()
  if (made?.kind !== 'child') { await a.auth.admin.deleteUser(data.user.id); return { error: 'We could not make a safe child sign-in. Please contact headquarters.' } }
  const { data: linked, error: e2 } = await a.from('children').update({ auth_user_id: data.user.id, username: d.username }).eq('id', c.id).is('auth_user_id', null).select('id')
  if (e2 || !linked?.length) { await a.auth.admin.deleteUser(data.user.id); return { error: e2 ? explain(e2) : 'This child already has a sign-in.' } }
}, 'Sign-in saved')
export const dataRequest = action(z.object({ child_id: id, note: optional(1000) }), async (d, { s }) => s.from('data_requests').insert({ ...d, kind: 'delete' }), 'Request sent. Headquarters will contact you before anything is deleted.')

export const requestJoin = action(z.object({ child: id, group: id, token: z.union([id, z.literal('')]).default('') }), async (d, { s }) => { const r = await s.rpc('request_membership', { p_child: d.child, p_group: d.group, ...(d.token && { p_token: d.token }) }); return r.error ? r : { ok: r.data === 'active' ? 'Welcome! Your child is now a member.' : 'Request sent. The leader will reply soon.' } })
export const leaveGroup = action(z.object({ membership: id }), async (d, { s }) => s.rpc('review_membership', { p_id: d.membership, p_status: 'ended' }), 'Membership ended')
export const signUpEvent = action(z.object({ event: id, child: id, permission: bool.default(false) }), async (d, { s }) => { const r = await s.rpc('register_for_event', { p_event: d.event, p_child: d.child, p_permission: d.permission }); return r.error ? r : { ok: r.data === 'waitlisted' ? 'The event is full. Your child is on the waiting list.' : 'Your child is signed up.' } })
export const cancelEvent = action(z.object({ event: id, child: id }), async (d, { s }) => s.rpc('cancel_registration', { p_event: d.event, p_child: d.child }), 'Sign-up cancelled')
export const tellAbsence = action(z.object({ event: id, child: id, note: text(500, 2) }), async (d, { s }) => s.rpc('set_absence_note', { p_event: d.event, p_child: d.child, p_note: d.note }), 'The leaders have been told')

export const logService = action(z.object({ child_id: z.union([id, z.literal('')]).default(''), group_id: id, project_id: z.union([id, z.literal('')]).default(''), project_name: text(140), category: keys(serviceKinds), served_on: date, hours: z.coerce.number().min(.25, 'At least a quarter hour').max(24), description: text(2000, 5), document_path: optional(200) }), async (d, { s, me }) => {
  if (!me.familyId) return { error: 'Create your family first.' }
  return s.from('service_submissions').insert({ ...d, family_id: me.familyId, child_id: d.child_id || null, project_id: d.project_id || null, document_path: d.document_path || null, volunteer_name: d.child_id ? '' : me.name })
}, 'Sent to your leader for approval')
export const removeService = action(z.object({ id }), async (d, { s }) => s.from('service_submissions').delete().eq('id', d.id), 'Removed')

export const postMessage = action(z.object({ channel: id, body: text(2000) }), async (d, { s, me }) => { const r = await s.from('messages').insert({ channel_id: d.channel, body: d.body } as never); return r.error ? r : { ok: me.isChild ? 'Sent to your leader first' : 'Sent' } })
export const moderate = action(z.object({ id, status: z.enum(['visible', 'removed']) }), async (d, { s }) => s.rpc('moderate_message', { p_id: d.id, p_status: d.status }), 'Done')
export const report = action(z.object({ group: id, message: id.optional(), photo: id.optional(), reason: text(2000, 3) }), async (d, { s }) => s.from('moderation_reports').insert({ group_id: d.group, message_id: d.message, photo_id: d.photo, reason: d.reason }), 'Reported to headquarters')
export const markRead = action(z.object({}), async (_, { s }) => s.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null), 'All read')

export const saveEntry = action(z.object({ id: z.union([id, z.literal('')]).default(''), child_id: id, title: text(120), body: text(8000), entry_date: date, season: z.enum(['spring', 'summer', 'autumn', 'winter', '']).default(''), share_with_leader: bool.default(false) }), async ({ id: entry, child_id, ...d }, { s }) => {
  const row = { ...d, season: d.season || null }
  return entry ? s.from('journal_entries').update(row).eq('id', entry) : s.from('journal_entries').insert({ ...row, child_id })
}, 'Saved in your journal')
export const deleteEntry = action(z.object({ id }), async (d, { s }) => s.from('journal_entries').delete().eq('id', d.id), 'Deleted')
export const markChapter = action(z.object({ child_id: id, section_id: id, done: bool }), async (d, { s }) => d.done ? s.from('guidebook_progress').insert({ child_id: d.child_id, section_id: d.section_id }) : s.from('guidebook_progress').delete().eq('child_id', d.child_id).eq('section_id', d.section_id), 'Saved')
export const startAward = action(z.object({ child: id }), async (d, { s }) => s.rpc('start_award', { p_child: d.child }), 'Your application has begun')
export const saveEvidence = action(z.object({ app: id, req: z.coerce.number().int(), statement: optional(4000) }), async (d, { s }) => s.rpc('save_award_evidence', { p_app: d.app, p_req: d.req, p_statement: d.statement }))
export const submitAward = action(z.object({ app: id, title: text(160, 3), summary: text(8000, 50) }), async (d, { s }) => s.rpc('submit_award', { p_app: d.app, p_title: d.title, p_summary: d.summary }), 'Sent to the review panel')
