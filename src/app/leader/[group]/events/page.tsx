import { Calendar } from '@/components/calendar'
import { EventForm } from '@/components/manage'
import { Card, PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { daysFromNow } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Events({ params }: { params: Promise<{ group: string }> }) {
  const { group: g } = await requireGroup((await params).group), { data } = await (await db()).from('events').select('*, event_registrations(status)').or(`group_id.eq.${g.id},group_id.is.null`).gte('ends_at', daysFromNow(-62)).order('starts_at').limit(300)
  return <><PageHead title="Events and Calendar" /><div className="grid gap-8"><Calendar events={(data ?? []).map(e => ({ ...e, href: e.group_id ? `/leader/${g.id}/events/${e.id}` : '/events', note: e.group_id ? `${e.event_registrations.filter(r => r.status === 'registered').length} signed up` : 'Headquarters' }))} /><Card title="Add an event"><EventForm group={g.id} /></Card></div></>
}
