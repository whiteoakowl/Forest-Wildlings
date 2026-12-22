import { moderate, postMessage, report } from '@/app/actions/family'
import { db } from '@/lib/supabase/server'
import type { Viewer } from '@/lib/auth'
import { Form } from './form'
import { When } from './local-time'
import { Refresh } from './refresh'
import { Area, Card, Empty, Input, More, Status } from './ui'
/** Group conversation. The database decides which channels and messages each person receives. */
export async function Circle({ group, me, moderator }: { group: { id: string; name: string }; me: Viewer; moderator?: boolean }) {
  const s = await db(), { data: ch } = await s.from('communication_channels').select('*').eq('group_id', group.id).eq('archived', false).order('audience')
  if (!ch?.length) return <Empty>There is no conversation for you here yet. Children need a parent’s permission for supervised messages.</Empty>
  const lists = await Promise.all(ch.map(c => s.from('messages').select('*').eq('channel_id', c.id).neq('status', 'removed').order('created_at', { ascending: false }).limit(60)))
  return <div className="grid gap-6 xl:grid-cols-2 items-start"><Refresh />{ch.map((c, i) => <Card key={c.id} title={c.name}><p className="muted text-sm mb-4">{c.audience === 'adults' ? 'Leaders and parents only.' : 'Children’s words appear after a leader approves them. Parents and leaders can read everything.'}</p>
    <ol className="grid gap-3 max-h-[28rem] overflow-auto pr-1" tabIndex={0} aria-label={`Messages in ${c.name}`}>{(lists[i].data ?? []).toReversed().map(m => <li key={m.id} className={`rounded-2xl p-3 ${m.author_id === me.id ? 'bg-soft/60 ml-6' : 'bg-pale mr-6'}`}><p className="text-sm flex flex-wrap items-center gap-2"><strong>{m.author_name || 'Former member'}</strong><span className="muted"><When at={m.created_at} /></span>{m.status === 'pending' && <Status s="pending" />}</p><p className="whitespace-pre-line break-words">{m.body}</p>
      <div className="flex flex-wrap gap-2 mt-1">{moderator && m.status === 'pending' && <Form action={moderate} hidden={{ id: m.id, status: 'visible' }} submit="Approve" small />}{moderator && <Form action={moderate} hidden={{ id: m.id, status: 'removed' }} submit="Remove" small tone="line" confirm="Remove this message for everyone?" />}{!moderator && m.author_id !== me.id && !me.isChild && <More label="Report"><Form action={report} hidden={{ group: group.id, message: m.id }} submit="Send to headquarters" small><Input label="What is wrong?" name="reason" required minLength={3} /></Form></More>}</div></li>)}{!lists[i].data?.length && <li className="muted">Nobody has written yet.</li>}</ol>
    <div className="mt-4"><Form action={postMessage} hidden={{ channel: c.id }} submit="Send" reset><Area label="Write a message" name="body" rows={2} required maxLength={2000} /></Form></div></Card>)}</div>
}
