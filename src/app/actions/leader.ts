'use server'
import { redirect } from 'next/navigation'
import { action, explain, bool, date, id, levelIds, optional, text, z } from '@/lib/action'
import { eventKinds, postKinds } from '@/lib/format'
const none = z.literal(''), orNone = z.union([id, none]).default(''), keys = (o: object) => z.enum(Object.keys(o) as [string, ...string[]])
const when = z.iso.datetime('Please choose a date and time')
/** RLS silently matches no rows when access is missing, so changes report that plainly. */
const changed = (r: { error: { message: string; code?: string } | null; data: unknown[] | null }) => r.error ? { error: r.error } : r.data?.length ? undefined : { error: 'You do not have permission to change that.' }

export const createInvite = action(z.object({ group: id, note: optional(120) }), async (d, { s, me }) => s.from('group_invitations').insert({ group_id: d.group, note: d.note, created_by: me.id }), 'Invitation made. Copy the link and send it.')
export const removeInvite = action(z.object({ id }), async (d, { s }) => s.from('group_invitations').delete().eq('id', d.id), 'Invitation removed')
export const decideMember = action(z.object({ id, status: z.enum(['active', 'declined', 'ended']) }), async (d, { s }) => s.rpc('review_membership', { p_id: d.id, p_status: d.status }), 'Done')
export const changeLevel = action(z.object({ child: id, level: z.coerce.number().int().min(1).max(7), reason: text(2000, 10) }), async (d, { s }) => s.rpc('set_child_level', { p_child: d.child, p_level: d.level, p_reason: d.reason }), 'Level recorded, with a certificate')
export const assignBadge = action(z.object({ children: z.array(id).min(1, 'Choose at least one child'), badge: id, stage: z.enum(['discover', 'develop', 'master']) }), async (d, { s }) => {
  const res = await Promise.all(d.children.map(c => s.rpc('assign_badge', { p_child: c, p_badge: d.badge, p_stage: d.stage }))), bad = res.filter(r => r.error)
  if (bad.length === res.length) return bad[0]
  return { ok: bad.length ? `Assigned to ${res.length - bad.length}. Not given to ${bad.length}: ${[...new Set(bad.map(r => explain(r.error!)))].join('. ')}.` : `Assigned to ${res.length}` }
})
export const recordRequirement = action(z.object({ assignment: id, requirement: id, done: bool }), async (d, { s }) => s.rpc('record_requirement', { p_assignment: d.assignment, p_requirement: d.requirement, p_done: d.done }), 'Recorded')
export const approveBadge = action(z.object({ assignment: id }), async (d, { s }) => s.rpc('approve_badge', { p_assignment: d.assignment }), 'Approved. It is now in the child’s permanent record.')
export const withdrawBadge = action(z.object({ assignment: id }), async (d, { s }) => changed(await s.from('badge_assignments').update({ status: 'withdrawn' }).eq('id', d.assignment).select('id')), 'Removed from the list')

export const saveEvent = action(z.object({ id: orNone, group: orNone, title: text(140, 3), kind: keys(eventKinds), description: optional(5000), starts_at: when, ends_at: when, location: text(200), level_ids: levelIds, capacity: z.union([none, z.coerce.number().int().min(1).max(5000)]).default(''), safety_info: optional(3000), requires_permission: bool.default(false) }).refine(d => d.ends_at > d.starts_at, { path: ['ends_at'], message: 'The end must be after the start' }), async ({ id: ev, group, ...d }, { s, me }) => {
  const row = { ...d, capacity: d.capacity || null }
  return ev ? changed(await s.from('events').update(row).eq('id', ev).select('id')) : s.from('events').insert({ ...row, group_id: group || null, created_by: me.id })
}, 'Event saved')
export const cancelEventAsLeader = action(z.object({ id, reason: text(500, 3) }), async (d, { s }) => changed(await s.from('events').update({ status: 'cancelled', cancel_reason: d.reason }).eq('id', d.id).select('id')), 'Cancelled. Families have been told.')
export const saveAttendance = action(z.looseObject({ event: id }), async (d, { s }) => {
  const marks = Object.entries(d).filter(([k, v]) => k.startsWith('a_') && ['present', 'absent', 'excused'].includes(String(v)))
  const r = await s.rpc('save_attendance', { p_event: d.event, p_marks: Object.fromEntries(marks.map(([k, v]) => [k.slice(2), String(v)])) })
  return r.error ? r : { ok: `Attendance saved for ${marks.length}` }
})
/** One meeting in the leaders' badge log. The database checks the leader, the group and each child. */
export const saveMeeting = action(z.object({ id: orNone, group: id, met_on: date, badge: orNone, stage: z.enum(['discover', 'develop', 'master']), notes: optional(5000), attended: z.array(id).default([]), earned: z.array(id).default([]) }), async (d, { s }) => {
  const r = await s.rpc('save_badge_meeting', { p_id: (d.id || null) as string, p_group: d.group, p_met_on: d.met_on, p_badge: (d.badge || null) as string, p_stage: (d.badge ? d.stage : null) as string, p_notes: d.notes, p_attended: d.attended, p_earned: d.earned })
  return r.error ? { error: r.error } : { ok: d.earned.length ? 'Saved, and the badges are on the children’s records' : 'Meeting saved' }
})
export const removeMeeting = action(z.object({ id, group: id }), async (d, { s }) => { const r = changed(await s.from('badge_meetings').delete().eq('id', d.id).select('id')); if (r) return r; redirect(`/leader/${d.group}/badge-log`) })
export const savePost = action(z.object({ id: orNone, group: orNone, kind: keys(postKinds), title: text(140, 3), body: text(10000), pinned: bool.default(false) }), async ({ id: post, group, ...d }, { s, me }) => {
  const row = { ...d }
  return post ? changed(await s.from('posts').update(row).eq('id', post).select('id')) : s.from('posts').insert({ ...row, group_id: group || null, author_id: me.id })
}, 'Published')
export const deletePost = action(z.object({ id }), async (d, { s }) => changed(await s.from('posts').delete().eq('id', d.id).select('id')), 'Deleted')

export const createAlbum = action(z.object({ group: id, title: text(120), event: orNone }), async (d, { s, me }) => s.from('photo_albums').insert({ group_id: d.group, title: d.title, event_id: d.event || null, created_by: me.id }), 'Album made')
export const deleteAlbum = action(z.object({ id }), async (d, { s }) => {
  const { data } = await s.from('photos').select('path').eq('album_id', d.id)
  const r = changed(await s.from('photo_albums').delete().eq('id', d.id).select('id'))
  if (!r && data?.length) await s.storage.from('group-photos').remove(data.map(p => p.path))
  return r
}, 'Album deleted')
export const addPhoto = action(z.object({ album: id, path: text(200).describe('photo'), caption: optional(300), children: z.array(id).default([]), nobody: bool.default(false) }), async (d, { s }) => {
  if (d.nobody === !!d.children.length) return { error: 'Tag every child in the photo, or tick that no child can be recognised.' }
  if (d.children.length) {
    const { data } = await s.from('consent_records').select('child_id').in('child_id', d.children).eq('kind', 'group_photos').is('revoked_at', null)
    if (new Set(data?.map(c => c.child_id)).size < d.children.length) return { error: 'One of these children does not have photo permission. This photo cannot be used.' }
  }
  return s.rpc('add_photo', { p_album: d.album, p_path: d.path, p_caption: d.caption, p_children: d.children })
}, 'Photo added')
export const deletePhoto = action(z.object({ id }), async (d, { s }) => { const { data, error } = await s.from('photos').delete().eq('id', d.id).select('path'); if (error || !data.length) return { error: error ?? 'You do not have permission to change that.' }; await s.storage.from('group-photos').remove(data.map(p => p.path)) }, 'Photo deleted')

export const reviewService = action(z.object({ id, approve: bool, note: optional(500) }), async (d, { s }) => s.rpc('review_service', { p_id: d.id, p_approve: d.approve, p_note: d.note }), 'Done')
export const saveProject = action(z.object({ group: orNone, title: text(140, 3), description: optional(3000), year: z.coerce.number().int().min(2020).max(2100), goal_hours: z.union([none, z.coerce.number().positive()]).default(''), is_great_forest_project: bool.default(false) }), async ({ group, ...d }, { s }) => s.from('service_projects').insert({ ...d, goal_hours: d.goal_hours || null, group_id: group || null, is_great_forest_project: !group && d.is_great_forest_project }), 'Project added')
const coord = (n: number) => z.union([none, z.coerce.number().min(-n).max(n)]).default('')
export const saveGroup = action(z.object({ id, name: text(120, 3), description: text(3000, 10), city: text(80), state: text(40), latitude: coord(90), longitude: coord(180), meeting_place: optional(300), meeting_schedule: text(300), level_ids: levelIds.refine(a => a.length > 0, 'Choose at least one level'), capacity: z.coerce.number().int().min(1).max(500), accepting_members: bool.default(false) }), async ({ id: g, ...d }, { s }) => changed(await s.from('groups').update({ ...d, latitude: d.latitude === '' ? null : d.latitude, longitude: d.longitude === '' ? null : d.longitude }).eq('id', g).select('id')))
export const verifyEvidence = action(z.object({ app: id, req: z.coerce.number().int() }), async (d, { s }) => s.rpc('verify_award_evidence', { p_app: d.app, p_req: d.req }), 'Verified')
