import Link from 'next/link'
import { createInvite, decideMember, removeInvite } from '@/app/actions/leader'
import { Form } from '@/components/form'
import { CopyLink } from '@/components/print-button'
import { Card, Input, PageHead, Table } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Members({ params }: { params: Promise<{ group: string }> }) {
  const { group: g } = await requireGroup((await params).group), s = await db()
  const [{ data }, { data: inv }, levels] = await Promise.all([s.from('group_memberships').select('*, children(id, first_name, last_name, level_id, birth_date, earned_badges(id))').eq('group_id', g.id).in('status', ['active', 'requested']).order('created_at'), s.from('group_invitations').select('*').eq('group_id', g.id).is('used_at', null).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }), getLevels()])
  const lv = (n?: number | null) => levels.find(l => l.id === n)?.name, asks = (data ?? []).filter(m => m.status === 'requested'), active = (data ?? []).filter(m => m.status === 'active')
  return <><PageHead title="Members" /><div className="grid gap-6">{asks.length > 0 && <Card title="Requests to join"><ul className="grid gap-3">{asks.map(m => <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 panel p-4!"><span><strong>{m.children?.first_name} {m.children?.last_name}</strong>, {lv(m.children?.level_id)}</span><div className="flex flex-wrap gap-2"><Form action={decideMember} hidden={{ id: m.id, status: 'active' }} submit="Welcome" small /><Form action={decideMember} hidden={{ id: m.id, status: 'declined' }} submit="Decline" small tone="line" confirm="Decline this request?" /></div></li>)}</ul></Card>}
    <Card title={`Active members (${active.length} of ${g.capacity})`}><Table head={['Name', 'Level', 'Badges', 'Since', '']} empty="No members yet. Send an invitation to begin.">{active.map(m => <tr key={m.id}><td><Link className="link" href={`/leader/${g.id}/members/${m.child_id}`}>{m.children?.first_name} {m.children?.last_name}</Link></td><td>{lv(m.children?.level_id)}</td><td>{m.children?.earned_badges.length}</td><td>{m.started_on && day(m.started_on)}</td><td><Form action={decideMember} hidden={{ id: m.id, status: 'ended' }} submit="End membership" small tone="line" confirm="End this membership? The child’s achievements are kept." /></td></tr>)}</Table></Card>
    <Card title="Invitations"><p className="muted mb-4">Each link welcomes one child, straight into the group.</p><Form action={createInvite} hidden={{ group: g.id }} submit="Make a link" small reset className="flex flex-wrap items-end gap-3"><Input label="Who is it for?" name="note" maxLength={120} /></Form><ul className="grid gap-3 mt-4">{inv?.map(i => <li key={i.id} className="flex flex-wrap items-center gap-3"><strong>{i.note || 'Invitation'}</strong><CopyLink path={`/join/${g.id}?token=${i.token}`} /><span className="muted text-sm">until {day(i.expires_at)}</span><Form action={removeInvite} hidden={{ id: i.id }} submit="Remove" small tone="line" /></li>)}</ul></Card></div></>
}
