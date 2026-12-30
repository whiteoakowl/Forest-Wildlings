import { getLevels } from '@/lib/content'
import { requireGroup } from '@/lib/auth'
import { csv } from '@/lib/csv'
import { serviceKinds } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { group: g } = await requireGroup((await params).id), s = await db(), type = new URL(req.url).searchParams.get('type'), n = `forest-wildlings-${type}`
  if (type === 'roster') {
    const levels = await getLevels(), { data } = await s.from('group_memberships').select('started_on, children(first_name, last_name, level_id, families(guardians(profiles(full_name, phone))), emergency_contacts(name, phone))').eq('group_id', g.id).eq('status', 'active')
    return csv(n, ['First name', 'Last name', 'Level', 'Member since', 'Guardians', 'Emergency contacts'], (data ?? []).map(({ started_on, children: c }) => [c?.first_name, c?.last_name, levels.find(l => l.id === c?.level_id)?.name, started_on, c?.families?.guardians.map(x => `${x.profiles?.full_name ?? ''} ${x.profiles?.phone ?? ''}`.trim()).join('; '), c?.emergency_contacts.map(x => `${x.name} ${x.phone}`).join('; ')]))
  }
  if (type === 'attendance') { const { data } = await s.from('attendance').select('status, children(first_name, last_name), events!inner(title, starts_at, group_id)').eq('events.group_id', g.id); return csv(n, ['Date', 'Event', 'First name', 'Last name', 'Status'], (data ?? []).map(a => [a.events.starts_at.slice(0, 10), a.events.title, a.children?.first_name, a.children?.last_name, a.status])) }
  if (type === 'badges') { const { data } = await s.from('earned_badges').select('*, levels(name), children(first_name, last_name)').eq('group_id', g.id).order('earned_on'); return csv(n, ['Date', 'First name', 'Last name', 'Badge', 'Level', 'Patch'], (data ?? []).map(b => [b.earned_on, b.children?.first_name, b.children?.last_name, b.badge_name, b.levels?.name, b.patch_status])) }
  if (type === 'service') { const { data } = await s.from('service_submissions').select('*, children(first_name, last_name)').eq('group_id', g.id).eq('status', 'approved').order('served_on'); return csv(n, ['Date', 'Volunteer', 'Project', 'Type', 'Hours'], (data ?? []).map(r => [r.served_on, r.children ? `${r.children.first_name} ${r.children.last_name}` : r.volunteer_name, r.project_name, serviceKinds[r.category], r.hours])) }
  return new Response('Unknown report', { status: 400 })
}
