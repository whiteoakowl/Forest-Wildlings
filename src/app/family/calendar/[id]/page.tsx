import { notFound } from 'next/navigation'
import { ChildSignUp, EventInfo } from '@/components/event-view'
import { PageHead } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Event({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireFamily(), { id } = await params, s = await db()
  const { data: e } = await s.from('events').select('*').eq('id', id).maybeSingle()
  if (!e) notFound()
  const { data: kids } = await s.from('children').select('id, first_name, level_id, group_memberships(group_id, status), event_registrations(status, absence_note, event_id)').eq('family_id', me.familyId)
  const can = (kids ?? []).filter(k => (!e.group_id || k.group_memberships.some(m => m.group_id === e.group_id && m.status === 'active')) && (!e.level_ids.length || e.level_ids.includes(k.level_id ?? 0)))
  return <><PageHead title={e.title} /><div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] items-start"><EventInfo e={e} /><div className="grid gap-4">{can.map(k => <ChildSignUp key={k.id} e={e} child={k} reg={k.event_registrations.find(r => r.event_id === id)} />)}{!can.length && <p className="panel">This event is not open to your children’s group or level.</p>}</div></div></>
}
