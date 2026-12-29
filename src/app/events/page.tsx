import { childNav, familyNav, Shell } from '@/components/shell'
import { When } from '@/components/local-time'
import { Empty, PageHead } from '@/components/ui'
import { requireViewer } from '@/lib/auth'
import { eventKinds } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Organization events', robots: { index: false } }
/** Events from headquarters, for anyone signed in. Group events stay in each group's own calendar. */
export default async function Events() {
  const me = await requireViewer(), { data } = await (await db()).from('events').select('*').is('group_id', null).gte('ends_at', new Date().toISOString()).order('starts_at')
  return <Shell me={me} name={me.isChild ? 'My journey' : 'Events'} nav={me.isChild ? childNav : familyNav}><PageHead title="Organization events">From headquarters, for members. Your own group’s meetings are in your calendar.</PageHead>
    {data?.length ? <ul className="grid gap-6 md:grid-cols-2">{data.map(e => <li key={e.id} className="card grid gap-2 content-start"><p><span className="tag">{eventKinds[e.kind]}</span> {e.status === 'cancelled' && <span className="tag tag-clay">Cancelled</span>}</p><h2 className="text-xl!">{e.title}</h2><p className="font-bold"><When at={e.starts_at} end={e.ends_at} /></p><p>{e.location}</p><p className="whitespace-pre-line">{e.description}</p></li>)}</ul> : <Empty>No organization events are planned just now.</Empty>}</Shell>
}
