import { saveMeeting } from '@/app/actions/leader'
import { getLevels } from '@/lib/content'
import { stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'
import { Form } from './form'
import { Area, Empty, Input, Select } from './ui'
type Meeting = { id: string; met_on: string; badge_id: string | null; stage: string | null; notes: string; badges: { name: string } | null; badge_meeting_children: { child_id: string; attended: boolean; earned: boolean; children: { first_name: string; last_name: string } | null }[] }
/** Adds a meeting to the badge log, or changes one. */
export async function MeetingForm({ group, m }: { group: string; m?: Meeting }) {
  const s = await db(), [{ data: mem }, { data: badges }, levels] = await Promise.all([s.from('group_memberships').select('children(id, first_name, last_name, level_id)').eq('group_id', group).eq('status', 'active'), s.from('badges').select('id, name, level_ids').eq('status', 'published').order('name'), getLevels()])
  const now = (mem ?? []).flatMap(x => x.children ?? []), marks = new Map((m?.badge_meeting_children ?? []).map(k => [k.child_id, k]))
  // Children who have left the group stay on the meetings they came to.
  const kids = [...now, ...[...marks.values()].filter(k => !now.some(c => c.id === k.child_id)).map(k => ({ id: k.child_id, first_name: k.children?.first_name ?? 'Former member', last_name: k.children?.last_name ?? '', level_id: null }))].sort((a, b) => a.first_name.localeCompare(b.first_name))
  const list = (badges ?? []).filter(b => now.some(k => k.level_id && b.level_ids.includes(k.level_id))).map(b => [b.id, b.name]), locked = [...marks.values()].some(k => k.earned)
  if (m?.badge_id && !list.some(b => b[0] === m.badge_id)) list.unshift([m.badge_id, m.badges?.name ?? 'This badge'])
  if (!kids.length) return <Empty>Add members first.</Empty>
  return <Form action={saveMeeting} hidden={{ id: m?.id, group, ...(locked && { badge: m!.badge_id, stage: m!.stage }) }} submit={m ? 'Save changes' : 'Save meeting'} reset={!m} className="grid gap-5" confirmIf="earned[]" confirm="Give this badge to the children ticked under Earned? It marks all the work for the stage as done, makes a certificate and goes on their permanent record.">
    <div className="grid gap-4 sm:grid-cols-3"><Input label="Date" name="met_on" type="date" required defaultValue={m?.met_on} />{locked ? <p className="sm:col-span-2 self-end">Badge: <strong>{m!.badges?.name}, {stages[m!.stage!]}</strong><br /><small className="muted">It cannot be changed, because a child earned it here.</small></p> : <><Select label="Badge worked on" name="badge" blank="No badge this time" options={list} defaultValue={m?.badge_id ?? ''} /><Select label="Stage" name="stage" options={stages} defaultValue={m?.stage ?? undefined} /></>}</div>
    <fieldset className="grid gap-2"><legend className="font-bold mb-2">Children</legend><p className="muted">Tick who came. Tick Earned only for a child who has finished all the work for this stage.</p><ul className="grid gap-2 lg:grid-cols-2">{kids.map(k => { const x = marks.get(k.id), n = `${k.first_name} ${k.last_name}`.trim(); return <li key={k.id} className="panel p-3! flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><span className="min-w-0"><strong>{n}</strong> <span className="muted text-sm">{levels.find(l => l.id === k.level_id)?.name}</span></span><span className="flex gap-5"><label className="check"><input type="checkbox" name="attended[]" value={k.id} defaultChecked={x?.attended} aria-label={`${n} came`} /><span>Came</span></label>{x?.earned ? <span className="tag self-center">Earned</span> : <label className="check"><input type="checkbox" name="earned[]" value={k.id} aria-label={`${n} earned the badge`} /><span>Earned</span></label>}</span></li> })}</ul></fieldset>
    <Area label="Notes" name="notes" rows={4} maxLength={5000} defaultValue={m?.notes} hint="For this group’s leaders and headquarters. Families do not see them." />
  </Form>
}
