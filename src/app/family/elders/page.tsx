import Link from 'next/link'
import { joinElders, leaveElders, saveElderSteps } from '@/app/actions/elders'
import { Emblem } from '@/components/badge'
import { Form } from '@/components/form'
import { Card, Check, PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
import { getAllLevels } from '@/lib/content'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Woodland Elders' }
export default async function Elders() {
  const me = await requireAdult(), l = (await getAllLevels()).find(x => x.audience === 'adult')!
  const { data: mine } = await (await db()).from('elders').select('*').eq('user_id', me.id).maybeSingle()
  const steps = l.advancement_expectations, done = steps.filter(x => mine?.steps.includes(x)).length
  return <><PageHead title={<span className="flex items-center gap-4"><Emblem art={l.artwork_path} motif={l.motif} color={l.color} size={72} />{l.name}</span>}>{mine ? `You joined on ${day(mine.joined_at)}. ${done} of ${steps.length} promises kept.` : l.tagline}</PageHead><div className="grid gap-6 max-w-3xl">
    {mine ? <><Card title="My six promises"><p className="mb-4">Mark each one when you feel you have kept it. Only you can see this page.</p><Form action={saveElderSteps} submit="Save my path"><div className="grid gap-3">{steps.map(x => <Check key={x} name="steps[]" value={x} defaultChecked={mine.steps.includes(x)}>{x}</Check>)}</div></Form>{done === steps.length && <p className="panel mt-5 font-serif text-lg">All six kept. Hang the lantern on a low branch, and begin again whenever you like.</p>}</Card>
      <Card title="Your guidebook"><p className="mb-4">A story, a year of practices, and pages to write on.</p><Link className="btn" href="/library/elders-guidebook">Open the guidebook</Link></Card></>
      : <Card title="A path of your own"><p className="mb-4">{l.description}</p><Form action={joinElders} submit="Join the Woodland Elders" /></Card>}
    <Card title="Good to know"><p>Being an Elder gives no access to children, groups or records. To help with children, <Link className="link" href="/groups">find a group to help</Link>. Screening comes first.</p>{mine && <Form action={leaveElders} submit="Leave the Woodland Elders" small tone="line" className="mt-4" confirm="Leave? Your marked promises will be deleted." />}</Card></div></>
}
