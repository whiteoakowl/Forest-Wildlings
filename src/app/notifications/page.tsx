import Link from 'next/link'
import { markRead } from '@/app/actions/family'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { childNav, familyNav, Shell } from '@/components/shell'
import { Empty, PageHead } from '@/components/ui'
import { requireViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Notifications', robots: { index: false } }
export default async function Notifications() {
  const me = await requireViewer(), { data } = await (await db()).from('notifications').select('*').order('created_at', { ascending: false }).limit(60)
  return <Shell me={me} name={me.isChild ? 'My journey' : 'Family portal'} nav={me.isChild ? childNav : familyNav}><PageHead title="Notifications" action={data?.some(n => !n.read_at) && <Form action={markRead} submit="Mark all as read" small tone="line" />} />{data?.length ? <ul className="grid gap-2">{data.map(n => <li key={n.id} className={`rounded-xl p-4 ${n.read_at ? 'bg-white' : 'bg-soft/60 font-bold'}`}>{n.href ? <Link className="hover:underline" href={n.href}>{n.title}</Link> : n.title}<span className="block muted text-sm font-normal"><When at={n.created_at} /></span></li>)}</ul> : <Empty>Nothing to tell you yet.</Empty>}</Shell>
}
