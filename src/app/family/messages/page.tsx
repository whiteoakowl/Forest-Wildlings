import Link from 'next/link'
import { Circle } from '@/components/circle'
import { Empty, PageHead } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Messages() {
  const me = await requireFamily(), { data } = await (await db()).from('group_memberships').select('groups(id, name), children!inner(family_id)').eq('status', 'active').eq('children.family_id', me.familyId)
  const groups = [...new Map((data ?? []).flatMap(m => m.groups ? [[m.groups.id, m.groups] as const] : [])).values()]
  return <><PageHead title="Group circle">Conversations with your group. There is no private messaging between adults and children.</PageHead>{groups.map(g => <section key={g.id} className="mb-10"><h2 className="mb-4">{g.name}</h2><Circle group={g} me={me} /></section>)}{!groups.length && <Empty action={<Link className="btn" href="/groups">Find a group</Link>}>Join a group to see its circle.</Empty>}</>
}
