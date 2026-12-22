import Link from 'next/link'
import { notFound } from 'next/navigation'
import { changeLevel } from '@/app/actions/leader'
import { Form } from '@/components/form'
import { ProgressEdit } from '@/components/progress-edit'
import { Certificates, Earned, History, loadRecord } from '@/components/record'
import { Area, Card, List, PageHead, Select } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { consentKinds, day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Member({ params }: { params: Promise<{ group: string; child: string }> }) {
  const p = await params, { group: g, lead } = await requireGroup(p.group), s = await db()
  if (!/^[0-9a-f-]{36}$/.test(p.child)) notFound()
  const { data: m } = await s.from('group_memberships').select('status, children(*)').eq('group_id', g.id).eq('child_id', p.child).in('status', ['active', 'requested']).maybeSingle(), c = m?.children
  if (!c) notFound()
  const [r, levels, { data: em }, { data: h }, { data: cons }, { data: gu }, { data: journal }, { data: aw }] = await Promise.all([loadRecord(c.id), getLevels(), s.from('emergency_contacts').select('*').eq('child_id', c.id), s.from('child_health').select('*').eq('child_id', c.id).maybeSingle(), s.from('consent_records').select('kind').eq('child_id', c.id).is('revoked_at', null), s.from('guardians').select('relationship, profiles(full_name, phone)').eq('family_id', c.family_id), s.from('journal_entries').select('*').eq('child_id', c.id).eq('share_with_leader', true).order('entry_date', { ascending: false }).limit(5), s.from('award_applications').select('id').eq('child_id', c.id).maybeSingle()])
  const level = levels.find(l => l.id === c.level_id), on = cons?.map(x => x.kind) ?? []
  return <><PageHead title={`${c.first_name} ${c.last_name}`} action={aw && <Link className="btn btn-line" href={`/award/${aw.id}`}>Forest Master application</Link>}>{level?.name}. Born {day(c.birth_date)}.</PageHead><div className="grid gap-6">
    <div className="grid gap-6 lg:grid-cols-2"><Card title="Contacts"><h3>Guardians</h3><ul className="ticks mb-4">{gu?.map((x, i) => <li key={i}>{x.profiles?.full_name}, {x.relationship}{x.profiles?.phone && `: ${x.profiles.phone}`}</li>)}</ul><h3>Emergency</h3>{em?.length ? <ul className="ticks">{em.map(x => <li key={x.id}>{x.name}, {x.relationship}: {x.phone}</li>)}</ul> : <p className="text-[#8a2f1d] font-bold">No emergency contact yet. Ask the family to add one.</p>}</Card>
      <Card title="Health and permissions">{h ? <><p><strong>Allergies:</strong> {h.allergies || 'None listed'}</p><p className="whitespace-pre-line"><strong>Notes:</strong> {h.medical_notes || 'None'}</p></> : <p className="muted">No health notes are shared with you. This does not mean there are none.</p>}<ul className="mt-4 grid gap-1">{Object.entries(consentKinds).map(([k, [t]]) => <li key={k}>{on.includes(k) ? '✓' : '✕'} {t}: {on.includes(k) ? 'allowed' : 'not allowed'}</li>)}</ul></Card></div>
    <Card title="Badges in progress" action={lead && <Link className="btn btn-sm" href={`/leader/${g.id}/badges`}>Assign a badge</Link>}><ProgressEdit list={r.active} /></Card>
    <Card title="Badges earned"><Earned r={r} /></Card>
    {!!journal?.length && <Card title="Shared journal entries"><ul className="grid gap-3">{journal.map(j => <li key={j.id}><strong>{j.title}</strong>, {day(j.entry_date)}<p className="whitespace-pre-line">{j.body}</p></li>)}</ul></Card>}
    <Card title="Move to another level"><p className="mb-3">Advancement follows what a child has learned and done, agreed with the family.</p>{level && <List className="mb-4" items={level.advancement_expectations} />}<Form action={changeLevel} hidden={{ child: c.id }} submit="Record new level" confirm="Record this change of level?" className="grid gap-4 max-w-2xl"><Select label="New level" name="level" options={levels.filter(l => l.id !== c.level_id).map(l => [l.id, l.name])} defaultValue={Math.min(7, (c.level_id ?? 0) + 1)} /><Area label="What has this child achieved?" name="reason" required minLength={10} /></Form></Card>
    <Card title="Certificates"><Certificates r={r} /></Card><History r={r} /></div></>
}
