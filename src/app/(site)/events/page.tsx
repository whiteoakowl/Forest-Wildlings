import { Hero } from '@/components/site-header'
import { Empty } from '@/components/ui'
import { When } from '@/components/local-time'
import { db } from '@/lib/supabase/server'
import { eventKinds } from '@/lib/format'
export const metadata = { title: 'Events', description: 'Public Forest Wildlings gatherings, workshops and service days.' }
export default async function Events() {
  const s = await db(), now = new Date().toISOString()
  const [{ data }, { data: news }] = await Promise.all([s.from('events').select('*').is('group_id', null).eq('is_public', true).gte('ends_at', now).order('starts_at'), s.from('posts').select('*').is('group_id', null).eq('is_public', true).order('created_at', { ascending: false }).limit(6)])
  return <><Hero title="Events">Open gatherings from headquarters. Group meetings are listed privately in each family’s portal.</Hero><div className="wrap band grid gap-12">{data?.length ? <ul className="grid gap-6 md:grid-cols-2">{data.map(e => <li key={e.id} className="card grid gap-2 content-start"><p><span className="tag">{eventKinds[e.kind]}</span> {e.status === 'cancelled' && <span className="tag tag-clay">Cancelled</span>}</p><h2 className="text-xl!">{e.title}</h2><p className="font-bold"><When at={e.starts_at} end={e.ends_at} /></p><p>{e.location}</p><p className="whitespace-pre-line">{e.description}</p></li>)}</ul> : <Empty>No public events are planned just now. New dates appear here as soon as they are set.</Empty>}
    {!!news?.length && <section className="grid gap-4"><h2>Organization news</h2><ul className="grid gap-4 md:grid-cols-2">{news.map(p => <li key={p.id} className="card"><h3>{p.title}</h3><p className="muted text-sm mb-2"><When at={p.created_at} dateOnly /></p><p className="whitespace-pre-line">{p.body}</p></li>)}</ul></section>}</div></>
}
