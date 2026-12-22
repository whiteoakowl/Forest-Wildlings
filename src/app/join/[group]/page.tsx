import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requestJoin } from '@/app/actions/family'
import { Form } from '@/components/form'
import { familyNav, Shell } from '@/components/shell'
import { Card, Empty, PageHead, Select } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Join a group' }
export default async function Join({ params, searchParams }: { params: Promise<{ group: string }>; searchParams: Promise<{ token?: string }> }) {
  const me = await requireFamily(), { group } = await params, { token } = await searchParams, s = await db()
  const [{ data: g }, { data: kids }] = await Promise.all([s.from('group_directory').select('*').eq('id', group).maybeSingle(), s.from('children').select('id, first_name').eq('family_id', me.familyId)])
  if (!g) notFound()
  return <Shell me={me} name="Family portal" nav={familyNav}><PageHead title={`Join ${g.name}`}>{g.city}, {g.state}. {g.meeting_schedule}</PageHead>{kids?.length ? <Card className="max-w-lg"><p className="mb-4">{token ? 'You have an invitation from the leader.' : 'The leader will see your child’s name, level and your contact details, and reply.'}</p><Form action={requestJoin} hidden={{ group, token }} submit={token ? 'Accept invitation' : 'Send request'}><Select label="Which child?" name="child" options={kids.map(k => [k.id, k.first_name])} /></Form></Card> : <Empty action={<Link className="btn" href="/family/children/new">Add a child</Link>}>Add your child first, then come back to this page.</Empty>}</Shell>
}
