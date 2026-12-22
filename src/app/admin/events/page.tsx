import { Calendar } from '@/components/calendar'
import { EventForm } from '@/components/manage'
import { Card, PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Events() { await requirePerm('content.manage'); const { data } = await (await db()).from('events').select('*, event_registrations(status)').is('group_id', null).order('starts_at').limit(300); return <><PageHead title="Events">Organization events, open to every member.</PageHead><div className="grid gap-8"><Calendar events={(data ?? []).map(e => ({ ...e, href: `/admin/events/${e.id}`, note: e.is_public ? 'Public' : 'Members' }))} /><Card title="Add an event"><EventForm /></Card></div></> }
