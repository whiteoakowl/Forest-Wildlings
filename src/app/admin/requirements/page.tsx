import Link from 'next/link'
import { Input, PageHead, Table } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Reqs({ searchParams }: { searchParams: Promise<{ q?: string }> }) { await requirePerm('curriculum.manage'); const { q } = await searchParams; let query = (await db()).from('badge_requirements').select('*, badges(id, name)').order('badge_id').order('position').limit(1000); if (q) query = query.ilike('body', `%${q}%`); const { data } = await query; return <><PageHead title="Badge Requirements">Search across every badge. Open a badge to change its requirements.</PageHead><form className="flex items-end gap-3 mb-5"><Input label="Words in the requirement" name="q" type="search" defaultValue={q} /><button className="btn btn-line">Search</button></form><Table head={['Badge', 'Stage', 'Requirement', '']} empty="No matches.">{(data ?? []).map(r => <tr key={r.id}><td><Link className="link" href={`/admin/badges/${r.badge_id}`}>{r.badges?.name}</Link></td><td>{stages[r.stage]}</td><td>{r.body}</td><td>{r.retired && 'Retired'}</td></tr>)}</Table></> }
