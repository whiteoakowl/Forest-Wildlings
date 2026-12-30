import { approveBadge, recordRequirement, withdrawBadge } from '@/app/actions/leader'
import { stages } from '@/lib/format'
import { Form } from './form'
import type { Record_ } from './record'
import { TaskExtra } from './task'
import { Empty } from './ui'
export function ProgressEdit({ list }: { list: (Record_['active'][number] & { who?: string })[] }) {
  if (!list.length) return <Empty>Nothing here just now.</Empty>
  return <ul className="grid gap-4 lg:grid-cols-2">{list.map(a => <li key={a.id} className="panel grid gap-3 content-start"><h3>{a.who && `${a.who}: `}{a.badges?.name} <span className="tag">{stages[a.stage]}</span></h3><ul className="grid gap-2">{a.reqs.map(q => <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-lg p-3"><div className="flex-1 min-w-40">{a.done.has(q.id) && '✓ '}{q.body}<TaskExtra t={q} /></div><Form action={recordRequirement} hidden={{ assignment: a.id, requirement: q.id, done: !a.done.has(q.id) }} submit={a.done.has(q.id) ? 'Undo' : 'Mark done'} small tone="line" /></li>)}</ul><div className="flex flex-wrap gap-3">{a.status === 'ready' && <Form action={approveBadge} hidden={{ assignment: a.id }} submit="Approve badge" confirm="Approve this badge? It becomes part of the child’s permanent record." />}<Form action={withdrawBadge} hidden={{ assignment: a.id }} submit="Withdraw" small tone="line" confirm="Withdraw this badge stage?" /></div></li>)}</ul>
}
