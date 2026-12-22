import { PageHead, Table } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Families({ params }: { params: Promise<{ group: string }> }) {
  const { group: g } = await requireGroup((await params).group), { data } = await (await db()).from('group_memberships').select('children(first_name, family_id, families(name, guardians(relationship, profiles(full_name, phone))))').eq('group_id', g.id).eq('status', 'active')
  const fam = new Map<string, { name: string; kids: string[]; g: string[] }>()
  for (const { children: c } of data ?? []) { if (!c) continue; const f = fam.get(c.family_id) ?? { name: c.families?.name ?? 'Family', kids: [], g: (c.families?.guardians ?? []).map(x => `${x.profiles?.full_name ?? 'Guardian'} (${x.relationship})${x.profiles?.phone ? `, ${x.profiles.phone}` : ''}`) }; f.kids.push(c.first_name); fam.set(c.family_id, f) }
  return <><PageHead title="Families">Use these details for group matters only.</PageHead><Table head={['Family', 'Children', 'Guardians']} empty="No families yet.">{[...fam].map(([k, f]) => <tr key={k}><td>{f.name}</td><td>{f.kids.join(', ')}</td><td>{f.g.map(x => <span key={x} className="block">{x}</span>)}</td></tr>)}</Table></>
}
