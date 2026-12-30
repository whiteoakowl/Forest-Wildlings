import Link from 'next/link'
import { notFound } from 'next/navigation'
import { removeMeeting } from '@/app/actions/leader'
import { Form } from '@/components/form'
import { MeetingForm } from '@/components/meeting-form'
import { Card, PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Meeting({ params }: { params: Promise<{ group: string; meeting: string }> }) {
  const { group, meeting } = await params, { group: g, lead } = await requireGroup(group)
  if (!lead || !/^[0-9a-f-]{36}$/.test(meeting)) notFound()
  const { data: m } = await (await db()).from('badge_meetings').select('id, met_on, badge_id, stage, notes, badges(name), badge_meeting_children(child_id, attended, earned, children(first_name, last_name))').eq('id', meeting).eq('group_id', g.id).maybeSingle()
  if (!m) notFound()
  return <><PageHead title={`Meeting on ${day(m.met_on)}`} action={<Link className="btn btn-line" href={`/leader/${g.id}/badge-log`}>Back to the badge log</Link>} /><div className="grid gap-6"><Card><MeetingForm key={JSON.stringify(m)} group={g.id} m={m} /></Card><Card title="Remove this meeting"><p className="mb-4">Badges that children earned here stay on their records.</p><Form action={removeMeeting} hidden={{ id: m.id, group: g.id }} submit="Remove meeting" tone="line" confirm="Remove this meeting and its notes from the log? This cannot be undone. Badges already earned are kept." /></Card></div></>
}
