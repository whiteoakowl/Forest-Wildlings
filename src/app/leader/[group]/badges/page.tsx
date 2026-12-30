import { assignBadge } from '@/app/actions/leader'
import { Form } from '@/components/form'
import { ProgressEdit } from '@/components/progress-edit'
import { loadRecord } from '@/components/record'
import { Card, Check, Empty, PageHead, Select } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Badges({ params }: { params: Promise<{ group: string }> }) {
  const { group: g, lead } = await requireGroup((await params).group), s = await db()
  const [levels, { data: mem }, { data: badges }] = await Promise.all([getLevels(), s.from('group_memberships').select('children(id, first_name, last_name, level_id)').eq('group_id', g.id).eq('status', 'active'), s.from('badges').select('id, name, level_ids').eq('status', 'published').order('name')])
  const kids = (mem ?? []).flatMap(m => m.children ?? []), rec = await Promise.all(kids.map(async k => (await loadRecord(k.id)).active.map(a => ({ ...a, who: k.first_name }))))
  return <><PageHead title="Badge Management">Requirements come from the official curriculum. You record progress and approve; you cannot change the requirements.</PageHead><div className="grid gap-6">{!lead ? <p className="panel">Only this group’s leaders assign and approve badges.</p> : <Card title="Assign a badge">{kids.length ? <Form action={assignBadge} submit="Assign"><div className="grid gap-4 sm:grid-cols-2"><Select label="Badge" name="badge" options={(badges ?? []).filter(b => kids.some(k => k.level_id && b.level_ids.includes(k.level_id))).map(b => [b.id, b.name])} /><Select label="Stage" name="stage" options={stages} /></div><fieldset><legend className="font-bold mb-2">For</legend><p className="muted mb-2">A badge can go to children whose level is ticked in its booklet.</p><div className="grid sm:grid-cols-3 gap-2">{kids.map(k => <Check key={k.id} name="children[]" value={k.id}>{k.first_name} {k.last_name} <span className="muted">({levels.find(l => l.id === k.level_id)?.name ?? 'no level yet'})</span></Check>)}</div></fieldset></Form> : <Empty>Add members first.</Empty>}</Card>}<Card title="In progress"><ProgressEdit list={rec.flat()} /></Card></div></>
}
