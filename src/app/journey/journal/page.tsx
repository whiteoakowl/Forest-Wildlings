import Link from 'next/link'
import { EntryForm } from '@/components/entry-form'
import { Card, Empty, PageHead } from '@/components/ui'
import { requireChild } from '@/lib/auth'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Journal() { const { child: c } = await requireChild(), { data } = await (await db()).from('journal_entries').select('*').eq('child_id', c.id).order('entry_date', { ascending: false }); return <><PageHead title="My Journal" action={<Link className="btn btn-line" href="/library?kind=journal">Print journal pages</Link>}>Your family can read your journal. Your leader sees only the pages you share.</PageHead><div className="grid gap-6"><Card title="A new page"><EntryForm child={c.id} /></Card>{data?.length ? <ul className="grid gap-4 md:grid-cols-2">{data.map(e => <li key={e.id} className="card"><p className="muted text-sm">{day(e.entry_date)} {e.share_with_leader && <span className="tag">Shared</span>}</p><h2 className="text-xl!"><Link className="hover:underline" href={`/journey/journal/${e.id}`}>{e.title}</Link></h2><p className="line-clamp-4 whitespace-pre-line">{e.body}</p></li>)}</ul> : <Empty>Your first page is waiting.</Empty>}</div></> }
