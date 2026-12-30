import { getViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
/** A guardian's copy of everything held about a child. Every read goes through the database rules. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getViewer(), { id } = await params, s = await db()
  if (!me?.familyId || !/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 })
  const { data: child } = await s.from('children').select('*').eq('id', id).eq('family_id', me.familyId).maybeSingle()
  if (!child) return new Response('Not found', { status: 404 })
  const tables = ['child_health', 'emergency_contacts', 'consent_records', 'group_memberships', 'level_history', 'badge_assignments', 'earned_badges', 'guidebook_progress', 'journal_entries', 'event_registrations', 'attendance', 'badge_meeting_children', 'service_submissions', 'certificates', 'award_applications', 'photo_children'] as const
  const rows = await Promise.all(tables.map(async t => [t, (await s.from(t).select('*').eq('child_id', id)).data ?? []]))
  const { data: messages } = await s.from('messages').select('body, status, created_at').eq('author_child_id', id)
  return new Response(JSON.stringify({ exported_at: new Date().toISOString(), child, ...Object.fromEntries(rows), messages }, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="forest-wildlings-child-record.json"', 'Cache-Control': 'private, no-store' } })
}
