import { closeMessage } from '@/app/actions/admin'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { Empty, PageHead, Status } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Inbox() { await requirePerm('content.manage'); const { data } = await (await db()).from('contact_messages').select('*').order('status', { ascending: false }).order('created_at', { ascending: false }).limit(200); return <><PageHead title="Contact Messages">Reply from your own email, then close the message.</PageHead>{data?.length ? <ul className="grid gap-4">{data.map(m => <li key={m.id} className="card"><p className="flex flex-wrap gap-2 items-center"><strong>{m.name}</strong><a className="link" href={`mailto:${m.email}`}>{m.email}</a><span className="tag tag-sand">{m.topic}</span><Status s={m.status} /><span className="muted"><When at={m.created_at} /></span></p><p className="whitespace-pre-line my-3">{m.body}</p><Form action={closeMessage} hidden={{ id: m.id, status: m.status === 'open' ? 'closed' : 'open' }} submit={m.status === 'open' ? 'Close' : 'Reopen'} small tone="line" /></li>)}</ul> : <Empty>No messages.</Empty>}</> }
