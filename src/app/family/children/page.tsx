import Link from 'next/link'
import { Empty, PageHead } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { db } from '@/lib/supabase/server'
export default async function Children() {
  const me = await requireFamily(), [{ data }, levels] = await Promise.all([(await db()).from('children').select('*').eq('family_id', me.familyId).order('birth_date'), getLevels()])
  return <><PageHead title="Children" action={<Link className="btn" href="/family/children/new">Add a child</Link>} />{data?.length ? <ul className="grid gap-4 md:grid-cols-2">{data.map(k => <li key={k.id}><Link className="card block hover:border-forest" href={`/family/children/${k.id}`}><strong className="font-serif text-xl">{k.first_name} {k.last_name}</strong><span className="block muted">{levels.find(l => l.id === k.level_id)?.name}</span><span className="link">Open profile</span></Link></li>)}</ul> : <Empty>No children yet.</Empty>}</>
}
