import Link from 'next/link'
import { redirect } from 'next/navigation'
import { checkTwoStep, signOut, stopTwoStep } from '@/app/actions/auth'
import { Form } from '@/components/form'
import { SetUp } from '@/components/two-step'
import { Input } from '@/components/ui'
import { getViewer, homeFor } from '@/lib/auth'
export const metadata = { title: 'Two-step sign-in' }
export default async function TwoStepPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const me = await getViewer(), { next } = await searchParams
  if (!me) redirect('/login')
  if (me.isChild) redirect('/journey')
  const out = <form action={signOut}><button className="link">Log out</button></form>
  if (me.hasFactor && me.needsTwoStep) return <><h1 className="text-2xl!">One more step</h1><p className="muted">Open your authenticator app and enter the six numbers for Forest Wildlings.</p><Form action={checkTwoStep} submit="Continue" hidden={{ next }}><Input label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" required /></Form><p>Lost your phone? Ask the person who looks after the website to reset it.</p>{out}</>
  if (me.hasFactor) return <><h1 className="text-2xl!">Two-step sign-in is on</h1><p>We ask for a code from your app each time you log in.</p>{me.staff ? <p className="muted">Headquarters accounts must keep it on.</p> : <Form action={stopTwoStep} submit="Turn it off" tone="line" confirm="Turn off two-step sign-in?" />}<Link className="link" href={homeFor(me)}>Back to my portal</Link></>
  return <><h1 className="text-2xl!">{me.staff ? 'Protect your headquarters account' : 'Two-step sign-in'}</h1><p>{me.staff ? 'Your account can reach children’s records, so a password is not enough.' : 'Protect the records of the children in your group with a second step.'} You need a free authenticator app, such as Google Authenticator, Microsoft Authenticator or your phone’s password app.</p><SetUp next={next} />{me.staff ? out : <Link className="link" href={homeFor(me)}>Not now</Link>}</>
}
