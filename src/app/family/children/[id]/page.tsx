/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { addContact, childLogin, dataRequest, leaveGroup, removeContact, saveChild, saveHealth, setConsent, startAward } from '@/app/actions/family'
import { FileField } from '@/components/file-field'
import { Form } from '@/components/form'
import { Certificates, Earned, History, InProgress, loadRecord } from '@/components/record'
import { Area, Card, Check, Input, More, PageHead, Status } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { consentKinds } from '@/lib/format'
import { signed } from '@/lib/storage'
import { db } from '@/lib/supabase/server'
export default async function Child({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireFamily(), { id } = await params, s = await db()
  const { data: c } = await s.from('children').select('*').eq('id', id).eq('family_id', me.familyId).maybeSingle()
  if (!c) notFound()
  const [r, levels, { data: h }, { data: contacts }, { data: consents }, { data: groups }, { data: award }, { data: reqs }, pics] = await Promise.all([loadRecord(id), getLevels(), s.from('child_health').select('*').eq('child_id', id).maybeSingle(), s.from('emergency_contacts').select('*').eq('child_id', id), s.from('consent_records').select('kind').eq('child_id', id).is('revoked_at', null), s.from('group_memberships').select('id, status, groups(name)').eq('child_id', id).in('status', ['active', 'requested']), s.from('award_applications').select('id, status').eq('child_id', id).maybeSingle(), s.from('data_requests').select('status').eq('child_id', id).eq('kind', 'delete').eq('status', 'open'), signed('child-photos', c.photo_path ? [c.photo_path] : [])])
  const on = new Set(consents?.map(x => x.kind)), level = levels.find(l => l.id === c.level_id), pic = c.photo_path && pics[c.photo_path]
  return <><PageHead title={<span className="flex items-center gap-4">{pic && <img src={pic} alt="" className="size-16 rounded-full object-cover" />}{c.first_name} {c.last_name}</span>} action={<Link className="btn btn-line" href={`/library?level=${c.level_id}`}>Open guidebooks</Link>}>{level?.name}</PageHead>
    <div className="grid gap-6">
      <Card title="Badges in progress"><InProgress r={r} /></Card>
      <Card title={`Badges earned (${r.earned.length})`} action={r.earned.some(e => e.patch_status === 'eligible') && <Link className="btn btn-sm btn-clay" href="/shop?category=patches">Order patches</Link>}><Earned r={r} /></Card>
      <Card title="Certificates"><Certificates r={r} /></Card>
      {c.level_id === 7 && <Card title="Forest Master Award">{award ? <Link className="btn" href={`/award/${award.id}`}>Open application</Link> : <Form action={startAward} hidden={{ child: id }} submit="Begin an application" />}</Card>}
      <History r={r} />
      <Card title="Group">{groups?.length ? <ul className="grid gap-3">{groups.map(g => <li key={g.id} className="flex flex-wrap items-center gap-3"><strong>{g.groups?.name ?? 'Requested group'}</strong><Status s={g.status} /><Form action={leaveGroup} hidden={{ membership: g.id }} submit={g.status === 'active' ? 'Leave group' : 'Withdraw request'} small tone="line" confirm="Are you sure?" /></li>)}</ul> : <Link className="btn" href="/groups">Find a group</Link>}</Card>
      <Card title="Permissions"><p className="muted mb-4">Change these at any time. We keep a record of each choice.</p><ul className="grid gap-4">{Object.entries(consentKinds).map(([k, [t, d]]) => <li key={k} className="flex flex-wrap items-center justify-between gap-3 border-b border-pale pb-4"><div className="max-w-prose"><strong>{t}</strong> <span className={`tag ${on.has(k) ? '' : 'tag-sand'}`}>{on.has(k) ? 'Allowed' : 'Not allowed'}</span><p>{d}</p></div><Form action={setConsent} hidden={{ child: id, kind: k, granted: !on.has(k) }} submit={on.has(k) ? 'Turn off' : 'Allow'} small tone={on.has(k) ? 'line' : undefined} /></li>)}</ul></Card>
      {on.has('child_account') && <Card title={`${c.first_name}’s sign-in`}><p className="mb-4">{c.username ? <>Username: <strong>{c.username}</strong>. Set a new password here if it is forgotten.</> : 'Choose a username that does not include a full name.'}</p><Form action={childLogin} hidden={{ child: id }} submit={c.username ? 'Save new sign-in' : 'Create sign-in'} className="grid gap-4 max-w-md"><Input label="Username" name="username" defaultValue={c.username ?? ''} autoComplete="off" required /><Input label="Password" name="password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters. Four short words work well." /></Form></Card>}
      <div className="grid gap-6 lg:grid-cols-2"><Card title="Details"><Form action={saveChild} hidden={{ child: id }}><Input label="First name" name="first_name" defaultValue={c.first_name} required /><Input label="Last name" name="last_name" defaultValue={c.last_name} /><Input label="Birth date" name="birth_date" type="date" defaultValue={c.birth_date} required /><Input label="Grade" name="grade" defaultValue={c.grade ?? ''} /><FileField bucket="child-photos" folder={id} name="photo_path" label="Profile photo" hint="Optional. Seen by your family and your child’s leaders." /></Form></Card>
        <Card title="Health and safety"><Form action={saveHealth} hidden={{ child_id: id }}><Area label="Allergies" name="allergies" defaultValue={h?.allergies} rows={2} /><Area label="Medical notes" name="medical_notes" defaultValue={h?.medical_notes} rows={3} /><Check name="share_with_leaders" defaultChecked={h?.share_with_leaders}>Share with this child’s leaders who are cleared to read health notes</Check></Form>
          <h3 className="mt-6 mb-2">Emergency contacts</h3><ul className="grid gap-2">{contacts?.map(x => <li key={x.id} className="flex flex-wrap justify-between gap-2 items-center"><span>{x.name}, {x.relationship}: {x.phone}</span><Form action={removeContact} hidden={{ contact: x.id }} submit="Remove" small tone="line" /></li>)}</ul><More label="Add a contact"><Form action={addContact} hidden={{ child_id: id }} submit="Add contact" reset><Input label="Name" name="name" required /><Input label="Relationship" name="relationship" required /><Input label="Phone" name="phone" type="tel" required /></Form></More></Card></div>
      <Card title="Privacy requests"><p className="mb-4">Download everything we hold about {c.first_name}, or ask us to delete it.</p><a className="btn btn-line" href={`/api/export/child/${id}`}>Download a copy</a>{reqs?.length ? <p className="mt-4">A deletion request is being handled.</p> : <More label="Ask us to delete this record"><Form action={dataRequest} hidden={{ child_id: id }} submit="Request deletion" tone="clay" confirm="Ask headquarters to delete this child’s record?"><Area label="Anything we should know?" name="note" /></Form></More>}</Card>
    </div></>
}
