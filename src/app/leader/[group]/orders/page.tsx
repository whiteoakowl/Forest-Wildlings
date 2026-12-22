import Link from 'next/link'
import { Card, PageHead, Status, Table } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { day, money, stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Orders({ params }: { params: Promise<{ group: string }> }) {
  const { group: g, viewer } = await requireGroup((await params).group), s = await db()
  const [{ data: o }, { data: e }] = await Promise.all([s.from('orders').select('*').eq('user_id', viewer.id).order('created_at', { ascending: false }).limit(30), s.from('earned_badges').select('id, badge_name, stage, patch_status, children(first_name)').eq('group_id', g.id).neq('patch_status', 'received').order('earned_on', { ascending: false }).limit(100)])
  return <><PageHead title="Shop and Orders" action={<Link className="btn" href="/shop">Open the shop</Link>} /><div className="grid gap-6"><Card title="Your orders"><Table head={['Order', 'Date', 'Total', 'Status']} empty="No orders yet.">{(o ?? []).map(x => <tr key={x.id}><td>{x.number}</td><td>{day(x.created_at)}</td><td>{money(x.total_cents)}</td><td><Status s={x.status} /></td></tr>)}</Table></Card><Card title="Patches on the way"><p className="muted mb-3">Parents order patches. This shows who is still waiting for a ceremony.</p><Table head={['Child', 'Badge', 'Patch']} empty="Every patch has arrived.">{(e ?? []).map(x => <tr key={x.id}><td>{x.children?.first_name}</td><td>{x.badge_name}, {stages[x.stage]}</td><td><Status s={x.patch_status === 'eligible' ? 'not_ordered' : x.patch_status} /></td></tr>)}</Table></Card></div></>
}
