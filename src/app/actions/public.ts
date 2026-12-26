'use server'
import { z } from 'zod'
import { action, bool, explain, formObject, levelIds, text, optional, type FormState } from '@/lib/action'
import { human, looksLikeSpam, NOT_HUMAN, slot, SLOW_DOWN, visitor } from '@/lib/guard'
import { report } from '@/lib/report'
import { adminDb } from '@/lib/supabase/server'
export async function contact(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get('website')) return { ok: 'Thank you. We will write back soon.' } // hidden field only bots fill in
  const p = z.object({ name: text(120), email: z.email('Please enter your email'), topic: text(120), body: text(4000, 10) }).safeParse(formObject(fd))
  if (!p.success) return { error: 'Please check your answers.', fields: Object.fromEntries(p.error.issues.map(i => [String(i.path[0]), i.message])) }
  if (!await human(fd)) return { error: NOT_HUMAN }
  if (!await slot('contact', await visitor(), 5, 60)) return { error: SLOW_DOWN }
  const { error } = await adminDb().from('contact_messages').insert({ ...p.data, status: looksLikeSpam(`${p.data.name} ${p.data.body}`) ? 'spam' : 'open' })
  return error ? { error: explain(error) } : { ok: 'Thank you. We will write back soon.' }
}
/** Problems in the visitor's own browser, sent by the error page. Limited, because anyone could call this. */
export async function reportBrowser(message: string, path: string) {
  if (!await slot('browser-ip', await visitor(), 10, 60) || !await slot('browser', 'all', 200, 60)) return
  await report('browser', String(message).slice(0, 300), String(path).slice(0, 200))
}
export const applyForGroup = action(z.object({
  group_name: text(120), city: text(80), state: text(40), description: text(3000, 40), assistant_leaders: optional(500), expected_members: z.coerce.number().int().min(4, 'Plan for at least 4 children').max(200), level_ids: levelIds.refine(a => a.length > 0, 'Choose at least one level'), meeting_schedule: text(300), contact_email: z.email(), contact_phone: text(40, 7),
  agreed_standards: bool.refine(Boolean, 'Please agree to the organization standards'), agreed_safeguarding: bool.refine(Boolean, 'Please agree to the safeguarding rules'),
}), async (d, { s, me }) => {
  const { data: open } = await s.from('group_applications').select('id').eq('applicant_id', me.id).eq('status', 'pending')
  if (open?.length) return { error: 'You already have an application waiting for review.' }
  return s.from('group_applications').insert({ ...d, applicant_id: me.id })
}, 'Application sent. We will be in touch about screening and next steps.')
export const applyAsLeader = action(z.object({ group: z.uuid(), statement: text(2000, 30) }), async (d, { s }) => s.rpc('apply_as_assistant', { p_group: d.group, p_statement: d.statement }), 'Thank you. The organization will contact you about screening.')
