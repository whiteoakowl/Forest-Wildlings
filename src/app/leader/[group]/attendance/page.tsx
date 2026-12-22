import Link from 'next/link'
import { When } from '@/components/local-time'
import { Card, PageHead, Table } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { daysFromNow } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Attendance({ params }: { params: Promise<{ group: string }> }) {
  const { group: g } = await requireGroup((await params).group), { data } = await (await db()).from('events').select('id, title, starts_at, event_registrations(status), attendance(status, child_id, children(first_name))').eq('group_id', g.id).eq('status', 'scheduled').lte('starts_at', daysFromNow(1)).order('starts_at', { ascending: false }).limit(60)
  const kids = new Map<string, { n: string; p: number; t: number }>()
  for (const e of data ?? []) for (const a of e.attendance) { const k = kids.get(a.child_id) ?? { n: a.children?.first_name ?? 'Member', p: 0, t: 0 }; k.t++; if (a.status === 'present') k.p++; kids.set(a.child_id, k) }
  return <><PageHead title="Attendance">Open an event to take the register.</PageHead><div className="grid gap-6"><Card title="Events"><Table head={['Event', 'When', 'Present', 'Signed up', '']} empty="No events yet.">{(data ?? []).map(e => <tr key={e.id}><td>{e.title}</td><td><When at={e.starts_at} /></td><td>{e.attendance.filter(a => a.status === 'present').length}</td><td>{e.event_registrations.filter(r => r.status === 'registered').length}</td><td><Link className="btn btn-sm btn-line" href={`/leader/${g.id}/events/${e.id}`}>{e.attendance.length ? 'Change' : 'Take register'}</Link></td></tr>)}</Table></Card><Card title="By child"><Table head={['Child', 'Present', 'Recorded']} empty="Nothing recorded yet.">{[...kids].map(([k, v]) => <tr key={k}><td>{v.n}</td><td>{v.p}</td><td>{v.t}</td></tr>)}</Table></Card></div></>
}
