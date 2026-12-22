import { notFound } from 'next/navigation'
import { saveEvidence, submitAward } from '@/app/actions/family'
import { verifyEvidence } from '@/app/actions/leader'
import { ForestMasterPatch } from '@/components/badge'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { childNav, familyNav, leaderNav, Shell } from '@/components/shell'
import { Area, Card, Input, Meter, PageHead, Status } from '@/components/ui'
import { requireViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Forest Master Award', robots: { index: false } }
export default async function Award({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireViewer(), { id } = await params, s = await db()
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const [{ data: a }, { data: reqs }] = await Promise.all([s.from('award_applications').select('*, children(id, first_name, last_name, family_id), award_evidence(*)').eq('id', id).maybeSingle(), s.from('award_requirements').select('*').order('id')])
  if (!a) notFound()
  const own = me.isChild || a.children?.family_id === me.familyId, edit = own && ['working', 'returned'].includes(a.status), lead = !own && me.leads.length > 0, n = a.award_evidence.filter(e => e.verified_at).length
  return <Shell me={me} name={me.isChild ? 'My journey' : own ? 'Family portal' : 'Leader portal'} nav={me.isChild ? childNav : own || !lead ? familyNav : leaderNav(me.leads[0].group_id)}><PageHead title="Forest Master Award" action={<Status s={a.status} />}>{a.children?.first_name} {a.children?.last_name}</PageHead><div className="grid gap-6">
    <Card><div className="flex flex-wrap gap-6 items-center"><ForestMasterPatch size={110} /><div className="grow grid gap-2"><p><strong>{n} of {reqs?.length} verified.</strong> A leader who is not a relative checks each piece of evidence.</p><Meter value={n} max={reqs?.length ?? 1} label="Requirements verified" />{a.presentation_at && <p>Final presentation: <strong><When at={a.presentation_at} /></strong></p>}{a.awarded_on && <p className="font-bold">Awarded {a.awarded_on}. The certificate is with your other certificates.</p>}</div></div>{a.panel_note && a.status === 'returned' && <p className="rounded-xl bg-[#f3e4dc] p-4 mt-4"><strong>From the panel:</strong> {a.panel_note}</p>}</Card>
    {reqs?.map(r => { const e = a.award_evidence.find(x => x.requirement_id === r.id); return <Card key={r.id} title={`${r.id}. ${r.title}`} action={e?.verified_at ? <span className="tag">Verified</span> : undefined}><p>{r.description}</p><p className="muted mb-4">Evidence: {r.evidence}</p>{edit ? <Form action={saveEvidence} hidden={{ app: id, req: r.id }} submit="Save evidence" small><Area label="Your evidence" name="statement" rows={4} defaultValue={e?.statement} hint="Say what you did, when, and who can confirm it. Changing it later removes the leader’s check." /></Form> : <p className="whitespace-pre-line panel">{e?.statement || 'Nothing written yet.'}</p>}{lead && !e?.verified_at && ['working', 'returned'].includes(a.status) && <div className="mt-4"><Form action={verifyEvidence} hidden={{ app: id, req: r.id }} submit="I have checked this evidence" small confirm="Confirm that you have checked this evidence yourself?" /></div>}</Card> })}
    <Card title="Capstone project">{edit ? <Form action={submitAward} hidden={{ app: id }} submit="Send to the review panel" disabled={n < (reqs?.length ?? 1)}><Input label="Project title" name="title" defaultValue={a.capstone_title} required minLength={3} /><Area label="Project summary" name="summary" rows={8} defaultValue={a.capstone_summary} required minLength={50} hint="Need, plan, partners, result and who keeps it going. Sending opens when every requirement is verified." /></Form> : <><strong>{a.capstone_title}</strong><p className="whitespace-pre-line">{a.capstone_summary || 'Not written yet.'}</p></>}</Card></div></Shell>
}
