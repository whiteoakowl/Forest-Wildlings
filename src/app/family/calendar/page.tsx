import { Calendar } from '@/components/calendar'
import { PageHead } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { daysFromNow } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Cal() {
  await requireFamily(); const s = await db(), since = daysFromNow(-31)
  const { data } = await s.from('events').select('*, event_registrations(status), groups(name)').gte('ends_at', since).order('starts_at').limit(300)
  return <><PageHead title="Family calendar">Your groups and organization events together.</PageHead><Calendar events={(data ?? []).map(e => ({ ...e, href: `/family/calendar/${e.id}`, note: e.event_registrations.some(r => r.status === 'registered') ? 'Signed up' : e.event_registrations.some(r => r.status === 'waitlisted') ? 'Waiting list' : e.groups?.name }))} /></>
}
