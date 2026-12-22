import Link from 'next/link'
import { startMembership } from '@/app/actions/commerce'
import { Form } from '@/components/form'
import { Hero } from '@/components/site-header'
import { Empty } from '@/components/ui'
import { getViewer } from '@/lib/auth'
import { money } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Membership and Pricing', description: 'Forest Wildlings family memberships and group registration.' }
const per = { month: 'a month', year: 'a year', once: 'one time' } as Record<string, string>
export default async function Pricing() {
  const [{ data }, me] = await Promise.all([(await db()).from('membership_plans').select('*').eq('active', true).order('price_cents'), getViewer()])
  const block = (aud: string, title: string, text: string) => { const plans = (data ?? []).filter(p => p.audience === aud); return <section className="grid gap-5"><div><h2>{title}</h2><p className="muted">{text}</p></div>{plans.length ? <ul className="grid gap-6 md:grid-cols-3">{plans.map(p => <li key={p.id} className="card grid gap-3 content-start"><h3>{p.name}</h3><p><strong className="font-serif text-3xl">{money(p.price_cents)}</strong> {per[p.billing]}</p><p>{p.description}</p>{me && !me.isChild ? <Form action={startMembership} hidden={{ plan: p.id }} submit="Choose this plan" /> : !me && <Link className="btn w-fit" href="/login?next=/pricing">Log in to choose</Link>}</li>)}</ul> : <Empty action={<Link className="link" href="/contact">Ask us</Link>}>Prices have not been announced yet.</Empty>}</section> }
  return <><Hero title="Membership and Pricing">Membership helps pay for guidebooks, leader training and insurance. Money should not keep a child out, so please ask us if it would.</Hero><div className="wrap band grid gap-14">{block('family', 'Family membership', 'One membership covers all the children in a family.')}{block('group', 'Group registration', 'Paid by a group leader when a group is approved.')}</div></>
}
