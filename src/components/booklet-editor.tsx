import Link from 'next/link'
import { saveBadgeLevels, saveTask } from '@/app/actions/admin'
import { getAllLevels } from '@/lib/content'
import { db } from '@/lib/supabase/server'
import { FileField } from './file-field'
import { Form } from './form'
import { taskKinds } from './task'
import { Area, Card, Check, Input, LevelChecks, More, Select } from './ui'
/** A badge booklet: the levels it is for, then the work for every level and the work for each one. */
export async function Booklet({ badge }: { badge: { id: string; slug: string; level_ids: number[] } }) {
  const [levels, { data }] = await Promise.all([getAllLevels(), (await db()).from('badge_requirements').select('*').eq('badge_id', badge.id).order('position')])
  const all = data ?? [], on = levels.filter(l => badge.level_ids.includes(l.id)), shared = all.some(q => q.level_id == null && !q.retired)
  type Task = (typeof all)[number]
  const form = (level: number | null, n: number, q?: Task) => <Form action={saveTask} hidden={{ id: q?.id, badge: badge.id, level: level ?? '' }} submit={q ? 'Save' : 'Add to the booklet'} small tone={q && 'line'} reset={!q} className="grid gap-3">
    <div className="grid gap-3 sm:grid-cols-[1fr_6rem]"><Select label="Kind" name="kind" options={taskKinds} defaultValue={q?.kind ?? 'requirement'} /><Input label="Order" name="position" type="number" min={1} max={99} defaultValue={q?.position ?? Math.min(99, n + 1)} /></div>
    <Input label="What to do" name="body" defaultValue={q?.body} required maxLength={500} /><Area label="Instructions (optional)" name="details" rows={q?.details ? 5 : 3} defaultValue={q?.details} maxLength={5000} />
    {q?.file_path && <p>Document: <a className="link break-all" href={`/api/booklet-file/${q.id}`} target="_blank">{q.file_name}</a></p>}
    <FileField docs bucket="booklet-files" name="file" label={q?.file_path ? 'Swap the document' : 'Document (optional)'} hint="PDF, Word (.docx) or photo, up to 15 MB. Members can open it." />
    {q && <div className="flex flex-wrap gap-x-6 gap-y-2">{q.file_path && <Check name="file_clear">Take the document off</Check>}<Check name="retired" defaultChecked={q.retired}>Hide (kept on old records)</Check></div>}
  </Form>
  const part = (level: number | null, name: string, hint: string) => {
    const list = all.filter(q => q.level_id === level).sort((a, b) => a.position - b.position), live = list.filter(q => !q.retired).length
    return <details key={name} className="panel" open={!level}><summary className="cursor-pointer"><h3 className="inline">{name}</h3> <span className="muted">{live ? `${live} to complete` : hint}</span></summary><div className="grid gap-4 pt-4">
      {level && <a className="link w-fit" href={`/api/pdf/badge/${badge.slug}?level=${level}`} target="_blank">Preview the pages for {name}</a>}
      <ul className="grid gap-3">{list.map(q => <li key={q.id} className={`rounded-xl bg-white p-4 ${q.retired ? 'opacity-60' : ''}`}><details><summary className="cursor-pointer"><span className="tag mr-2">{taskKinds[q.kind]}</span><strong>{q.body}</strong> <span className="muted">{[q.file_name, q.retired && 'hidden'].filter(Boolean).join(', ')}</span></summary><div className="grid gap-3 pt-4">{form(level, list.length, q)}<Link className="link text-sm" href={`/admin/history/badge_requirements/${q.id}`}>History</Link></div></details></li>)}</ul>
      <More label={level ? `Add work for ${name}` : 'Add something for every level'}>{form(level, list.length)}</More></div></details>
  }
  return <Card title="Badge booklet"><p className="muted mb-4 max-w-prose">Tick the levels this badge is for. A child can earn it once they reach the lowest level you tick, as long as their own level is ticked too. They earn it by finishing the work for their own level, and can earn it again at the next level. Anything under “Every level” is added for everybody.</p>
    <Form action={saveBadgeLevels} hidden={{ badge: badge.id }} submit="Save levels" small className="grid gap-4 mb-6"><LevelChecks levels={levels} value={badge.level_ids} /></Form>
    <p className="mb-4"><a className="btn btn-sm btn-line" href={`/api/pdf/badge/${badge.slug}`} target="_blank">Open the whole booklet</a></p>
    <div className="grid gap-4">{part(null, 'Every level', 'Nothing yet')}{on.map(l => part(l.id, l.name, shared ? 'Nothing extra. They do the work for every level.' : 'Nothing yet, so this level cannot start the badge.'))}</div>
    <p className="muted mt-4">Hide a piece instead of removing it, so earlier records stay true. Badges already earned keep the wording they were earned under.</p></Card>
}
