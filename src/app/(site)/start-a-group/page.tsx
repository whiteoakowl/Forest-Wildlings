import Link from 'next/link'
import { applyForGroup } from '@/app/actions/public'
import { Form } from '@/components/form'
import { Hero } from '@/components/site-header'
import { Area, Card, Check, Input, LevelChecks, Status } from '@/components/ui'
import { getViewer } from '@/lib/auth'
import { getLevels, getSettings } from '@/lib/content'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Start a Group', description: 'Apply to start a Forest Wildlings group in your community.' }
const steps = [['Apply', 'Tell us about your community, your helpers and where you would meet.'], ['Screening', 'Headquarters arranges a background check for every leader before approval.'], ['Welcome', 'Receive your group number, leader manuals and portal, then open your doors.']]
export default async function StartGroup() {
  const [me, levels, org] = await Promise.all([getViewer(), getLevels(), getSettings()])
  const { data: mine } = me && !me.isChild ? await (await db()).from('group_applications').select('*').eq('applicant_id', me.id).order('created_at', { ascending: false }) : { data: [] }
  return <><Hero title="Start a Group">You do not need to be a naturalist. You need steadiness, a second adult and a willingness to get wet.</Hero><div className="wrap band grid gap-10">
    <ol className="grid gap-6 md:grid-cols-3">{steps.map(([t, d], i) => <li key={t} className="panel"><h2 className="text-lg!">{i + 1}. {t}</h2><p>{d}</p></li>)}</ol>
    {!!mine?.length && <Card title="Your applications"><ul className="grid gap-3">{mine.map(a => <li key={a.id} className="flex flex-wrap gap-3 items-center"><strong>{a.group_name}</strong><Status s={a.status} />{a.review_note && <span>{a.review_note}</span>}</li>)}</ul></Card>}
    {!org.group_registration_open ? <p className="panel">Group registration is closed for the moment. Please write to us and we will tell you when it opens.</p> : me?.isChild ? <p className="panel">Group applications are for adults.</p> : !me ? <div className="card grid gap-3 justify-items-start"><h2>First, create an adult account</h2><p>We link the application to your account so you can follow it.</p><div className="flex flex-wrap gap-3"><Link className="btn" href="/register?next=/start-a-group">Create account</Link><Link className="btn btn-line" href="/login?next=/start-a-group">Log in</Link></div></div> :
      <Card title="Group application"><Form action={applyForGroup} submit="Send application" className="grid gap-5 max-w-3xl"><div className="grid gap-4 sm:grid-cols-2"><Input label="Proposed group name" name="group_name" required maxLength={120} /><Input label="Children you expect" name="expected_members" type="number" min={4} max={200} defaultValue={12} required /><Input label="City or town" name="city" required /><Input label="State" name="state" required /><Input label="Contact email" name="contact_email" type="email" defaultValue={me.email} required /><Input label="Contact phone" name="contact_phone" type="tel" defaultValue={me.phone} required /></div><Area label="Tell us about the group and yourself" name="description" hint="Who is it for, where would you meet, and what experience do you bring?" required minLength={40} /><Input label="Assistant leaders" name="assistant_leaders" hint="Names of adults who would help. Each will need an account and screening." /><Input label="When would you meet?" name="meeting_schedule" placeholder="Saturdays, 9:30 to 11:30" required /><LevelChecks levels={levels} /><blockquote className="panel">{org.safeguarding_statement}</blockquote><Check name="agreed_standards" required>We will follow the organization standards and the official curriculum.</Check><Check name="agreed_safeguarding" required>We agree to background screening and the safeguarding rules, including two screened adults at every meeting.</Check></Form></Card>}
  </div></>
}
