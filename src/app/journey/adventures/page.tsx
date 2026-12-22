import { Calendar } from '@/components/calendar'
import { PageHead } from '@/components/ui'
import { requireChild } from '@/lib/auth'
import { daysFromNow } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Adventures() { const { child: c } = await requireChild(), { data } = await (await db()).from('events').select('*, event_registrations(status, child_id)').gte('ends_at', daysFromNow(-14)).order('starts_at').limit(100); return <><PageHead title="My Adventures">A grown-up in your family signs you up.</PageHead><Calendar events={(data ?? []).filter(e => !e.level_ids.length || e.level_ids.includes(c.level_id ?? 0)).map(e => ({ ...e, href: `/journey/adventures/${e.id}`, note: e.event_registrations.some(r => r.child_id === c.id && r.status === 'registered') ? 'You are going' : undefined }))} /></> }
