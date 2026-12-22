import Link from 'next/link'
import { redirect } from 'next/navigation'
import { familyNav, Shell } from '@/components/shell'
import { Empty, PageHead, Status } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Leader portal', robots: { index: false } }
export default async function Leader() {
  const me = await requireAdult()
  if (me.leads.length === 1 && !me.regions.length && !me.perms.has('groups.manage')) redirect(`/leader/${me.leads[0].group_id}`)
  const s = await db(), all = me.perms.has('groups.manage') || me.regions.length > 0
  const { data } = all ? await s.from('groups').select('id, name, group_number, city, state, status, region_id').order('name') : { data: me.leads.map(l => ({ ...l.groups!, city: '', state: '', region_id: null })) }
  const list = (data ?? []).filter(g => me.perms.has('groups.manage') || me.regions.includes(g.region_id ?? '') || me.leads.some(l => l.group_id === g.id))
  return <Shell me={me} name="Leader portal" nav={familyNav}><PageHead title="Your groups" />{list.length ? <ul className="grid gap-4 md:grid-cols-2">{list.map(g => <li key={g.id}><Link href={`/leader/${g.id}`} className="card block hover:border-forest"><strong className="font-serif text-xl">{g.name}</strong><span className="block muted">{[g.group_number, g.city, g.state].filter(Boolean).join(', ')}</span><Status s={g.status} /></Link></li>)}</ul> : <Empty action={<Link className="btn" href="/start-a-group">Start a group</Link>}>{me.pendingLeads.length ? 'Your leader application is being reviewed. Headquarters will contact you about screening.' : 'You do not lead a group yet.'}</Empty>}</Shell>
}
