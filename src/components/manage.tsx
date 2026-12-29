import { cancelEventAsLeader, deletePost, saveAttendance, saveEvent, savePost } from '@/app/actions/leader'
import { getLevels } from '@/lib/content'
import { eventKinds, postKinds } from '@/lib/format'
import type { Database } from '@/lib/database.types'
import { getViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { Form } from './form'
import { When, WhenInput } from './local-time'
import { EventInfo } from './event-view'
import { Area, Card, Check, Empty, Input, LevelChecks, More, Select, Table } from './ui'
type Tab<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']

export async function EventForm({ group, e }: { group?: string; e?: Tab<'events'> }) {
  const levels = await getLevels()
  return <Form action={saveEvent} hidden={{ id: e?.id, group }} submit={e ? 'Save changes' : 'Add event'} reset={!e}><div className="grid gap-4 sm:grid-cols-2"><Input label="Title" name="title" defaultValue={e?.title} required minLength={3} /><Select label="Type" name="kind" options={eventKinds} defaultValue={e?.kind ?? 'meeting'} /><WhenInput label="Starts" name="starts_at" value={e?.starts_at} /><WhenInput label="Ends" name="ends_at" value={e?.ends_at} /><Input label="Place" name="location" defaultValue={e?.location} required /><Input label="Places available" name="capacity" type="number" min={1} defaultValue={e?.capacity ?? ''} hint="Leave empty for no limit. Extra sign-ups go on a waiting list." /></div><Area label="Description" name="description" defaultValue={e?.description} /><Area label="What to bring, risks and safety plan" name="safety_info" defaultValue={e?.safety_info} /><LevelChecks levels={levels} value={e?.level_ids} /><p className="muted text-sm">Leave every level empty to invite them all.</p><Check name="requires_permission" defaultChecked={e?.requires_permission ?? true}>A parent must give permission for each child</Check>{!group && <Check name="is_public" defaultChecked={e?.is_public}>Show on the public website</Check>}</Form>
}
export async function EventManage({ e, group }: { e: Tab<'events'>; group?: string }) {
  const s = await db()
  const [{ data: regs }, { data: marks }, { data: members }] = await Promise.all([s.from('event_registrations').select('*, children(id, first_name, last_name)').eq('event_id', e.id).order('created_at'), s.from('attendance').select('*').eq('event_id', e.id), group && !e.requires_permission ? s.from('group_memberships').select('children(id, first_name, last_name)').eq('group_id', group).eq('status', 'active') : Promise.resolve({ data: [] })])
  const going = (regs ?? []).filter(r => r.status === 'registered'), list = new Map([...going.map(r => r.children), ...(members ?? []).map(m => m.children)].flatMap(c => c ? [[c.id, c] as const] : []))
  return <div className="grid gap-6"><EventInfo e={e} />
    <Card title={`Attendance (${going.length} signed up)`}>{list.size ? <Form action={saveAttendance} hidden={{ event: e.id }} submit="Save attendance"><Table head={['Child', 'Present', 'Excused', 'Absent', 'Note']}>{[...list.values()].map(c => { const m = marks?.find(x => x.child_id === c.id)?.status; return <tr key={c.id}><th scope="row" className="text-left">{c.first_name} {c.last_name}</th>{['present', 'excused', 'absent'].map(v => <td key={v}><label className="inline-grid place-items-center min-w-11 min-h-11"><input type="radio" className="size-5 accent-forest" name={`a_${c.id}`} value={v} defaultChecked={m === v} aria-label={`${c.first_name} ${v}`} /></label></td>)}<td>{regs?.find(r => r.child_id === c.id)?.absence_note}</td></tr> })}</Table></Form> : <p className="muted">Nobody has signed up yet.</p>}
      {(regs ?? []).some(r => r.status === 'waitlisted') && <p className="mt-4"><strong>Waiting list:</strong> {regs!.filter(r => r.status === 'waitlisted').map(r => r.children?.first_name).join(', ')}</p>}</Card>
    <Card title="Change this event"><More label="Edit details"><EventForm group={group} e={e} /></More>{e.status === 'scheduled' && <More label="Cancel this event"><Form action={cancelEventAsLeader} hidden={{ id: e.id }} submit="Cancel event" tone="clay" confirm="Cancel this event and tell every family?"><Input label="Reason, as families will see it" name="reason" required minLength={3} /></Form></More>}</Card></div>
}
export async function PostManage({ group, kinds }: { group?: string; kinds: string[] }) {
  let q = (await db()).from('posts').select('*').in('kind', kinds).order('created_at', { ascending: false }).limit(60)
  q = group ? q.eq('group_id', group) : q.is('group_id', null)
  const { data } = await q, mayDelete = group || (await getViewer())?.perms.has('records.delete'), opts = Object.fromEntries(kinds.map(k => [k, postKinds[k]]))
  const form = (p?: Tab<'posts'>) => <Form action={savePost} hidden={{ id: p?.id, group }} submit={p ? 'Save changes' : 'Publish'} reset={!p}><div className="grid gap-4 sm:grid-cols-2"><Input label="Title" name="title" defaultValue={p?.title} required minLength={3} /><Select label="Type" name="kind" options={opts} defaultValue={p?.kind} /></div><Area label="Message" name="body" rows={5} defaultValue={p?.body} required /><Check name="pinned" defaultChecked={p?.pinned}>Pin to the top</Check>{!group && <Check name="is_public" defaultChecked={p?.is_public}>Show on the public website</Check>}</Form>
  return <div className="grid gap-6"><Card title="Write something new">{form()}</Card>{data?.length ? data.map(p => <Card key={p.id} title={p.title}><p className="text-sm muted mb-2"><span className="tag">{postKinds[p.kind]}</span> <When at={p.created_at} /></p><p className="whitespace-pre-line max-w-prose">{p.body}</p><More label="Edit or delete"><div className="grid gap-5">{form(p)}{mayDelete && <Form action={deletePost} hidden={{ id: p.id }} submit="Delete" small tone="line" confirm="Delete this for everyone?" />}</div></More></Card>) : <Empty>Nothing published yet.</Empty>}</div>
}
