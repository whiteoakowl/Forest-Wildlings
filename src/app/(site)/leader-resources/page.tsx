import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { Card, List } from '@/components/ui'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Leader Resources', description: 'What Forest Wildlings leaders receive, and the research behind our program.' }
export default async function LeaderResources() {
  const { data } = await (await db()).from('research_sources').select('*').order('title')
  return <><Hero title="Leader Resources" action={<><Link className="btn" href="/start-a-group">Start a Group</Link><Link className="btn btn-line" href="/library?kind=leader_manual">Open leader manuals</Link></>}>You bring the time and the care. We bring the plans.</Hero><div className="wrap band grid gap-10"><div className="grid gap-6 md:grid-cols-3"><Card title="For planning"><List items={['A leader manual for each level', 'Twelve meeting plans a year per level', 'Full lesson plans with timing and materials', 'Seasonal collections and skills handbooks']} /></Card><Card title="For your group"><List items={['Rosters, calendar and attendance', 'Badge assignment and approval', 'Announcements and private albums', 'Service hours and reports']} /></Card><Card title="For safety"><List items={['Screening before approval', 'Two adults at every meeting', 'Moderated youth messages', 'Risk and benefit sheets']} /></Card></div>
    <section className="grid gap-4"><h2>Sources we studied</h2><p className="max-w-prose">We read these and wrote our own material. Where a source has not been read yet, we say so and do not rely on it.</p><ul className="grid gap-4 md:grid-cols-2">{data?.map(r => <li key={r.id} className="card p-5!"><h3><a className="hover:underline" href={r.url} rel="noopener">{r.title}</a></h3><p className="muted">{r.author}</p><p className="mt-2">{r.ideas}</p>{r.review_status === 'to_review' && <p className="tag tag-clay mt-2">Not yet reviewed</p>}</li>)}</ul></section></div></>
}
