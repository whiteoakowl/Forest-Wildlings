import Link from 'next/link'
import { Award } from 'lucide-react'
import { Patch } from '@/components/badge'
import { MeetingForm } from '@/components/meeting-form'
import { Card, Empty, PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { day, stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'
const size = 30
export default async function BadgeLog({ params, searchParams }: { params: Promise<{ group: string }>; searchParams: Promise<{ page?: string }> }) {
  const { group: g, lead } = await requireGroup((await params).group), page = Math.max(1, Math.min(1000, Math.trunc(Number((await searchParams).page)) || 1))
  const { data, count } = await (await db()).from('badge_meetings').select('id, met_on, stage, notes, badges(name, motif, artwork_path, badge_categories(color)), badge_meeting_children(attended, earned, children(first_name, last_name))', { count: 'exact' }).eq('group_id', g.id).order('met_on', { ascending: false }).order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1)
  const names = (l: { children: { first_name: string; last_name: string } | null }[]) => l.map(k => k.children ? `${k.children.first_name} ${k.children.last_name}`.trim() : 'Former member').sort().join(', ')
  return <><PageHead title="Badge Log" action={<a className="btn" href={`/api/pdf/group-badges/${g.id}`} target="_blank"><Award size={18} aria-hidden />Badges earned</a>}>Each meeting: who came, the badge you worked on, who earned it, and your notes.</PageHead>
    <div className="grid gap-6">{lead && <Card title="Add a meeting"><MeetingForm group={g.id} /></Card>}
      <Card title={`Meetings (${count ?? 0})`}>{!data?.length ? <Empty>No meetings here yet.</Empty> : <ul className="grid gap-4">{data.map(m => { const came = m.badge_meeting_children.filter(k => k.attended), won = m.badge_meeting_children.filter(k => k.earned); return <li key={m.id} className="panel grid gap-3"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3">{m.badges && <Patch motif={m.badges.motif} color={m.badges.badge_categories?.color} art={m.badges.artwork_path} size={64} />}<div><h3>{day(m.met_on)}</h3><p>{m.stage ? `${m.badges?.name ?? 'A badge that is hidden just now'}, ${stages[m.stage]}` : 'No badge'}</p></div></div>{lead && <Link className="btn btn-sm btn-line" href={`/leader/${g.id}/badge-log/${m.id}`} aria-label={`Change the meeting on ${day(m.met_on)}`}>Change</Link>}</div>
        <p><strong>Came ({came.length}):</strong> {names(came) || 'Nobody marked'}</p>{m.stage && <p><strong>Earned the badge ({won.length}):</strong> {names(won) || 'Nobody yet'}</p>}{m.notes && <p className="whitespace-pre-line break-words"><strong>Notes:</strong> {m.notes}</p>}</li> })}</ul>}
        {(count ?? 0) > size && <nav aria-label="Pages" className="flex gap-3 mt-5">{page > 1 && <Link className="btn btn-sm btn-line" href={`?page=${page - 1}`}>Newer</Link>}{page * size < count! && <Link className="btn btn-sm btn-line" href={`?page=${page + 1}`}>Older</Link>}</nav>}</Card></div></>
}
