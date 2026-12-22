import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { Check, Empty, Input, Select } from '@/components/ui'
import GroupMap from '@/components/group-map'
import { NearMe } from '@/components/near-me'
import { db } from '@/lib/supabase/server'
import { getLevels } from '@/lib/content'
export const metadata = { title: 'Find a Group', description: 'Find a Forest Wildlings group near you by town, distance, age level and open places.' }
const miles = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 7918 * Math.asin(Math.sqrt(h)) }
export default async function Groups({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const f = await searchParams
  const [{ data }, levels] = await Promise.all([(await db()).from('group_directory').select('*').order('name'), getLevels()])
  const lat = Number(f.lat), lng = Number(f.lng), near = !!f.lat && !!f.lng && Number.isFinite(lat) && Number.isFinite(lng), q = (f.q ?? '').trim().toLowerCase()
  const list = (data ?? []).map(g => ({ ...g, away: near && g.latitude != null && g.longitude != null ? miles(lat, lng, g.latitude, g.longitude) : null }))
    .filter(g => (!q || `${g.name} ${g.city} ${g.state} ${g.region ?? ''}`.toLowerCase().includes(q)) && (!f.level || g.level_ids?.includes(Number(f.level))) && (!f.open || (g.accepting_members && (g.open_places ?? 0) > 0)) && (!near || (g.away != null && g.away <= (Number(f.miles) || 50))))
    .sort((a, b) => (a.away ?? 0) - (b.away ?? 0))
  const pins = list.filter(g => g.latitude != null && g.longitude != null).map(g => ({ id: g.id!, name: g.name!, city: g.city!, state: g.state!, lat: g.latitude!, lng: g.longitude! }))
  return <><Hero title="Find a Group">Every group meets outdoors, year round, with screened leaders. Exact meeting places are shared with families after they join.</Hero>
    <div className="wrap band grid gap-8">
      <div className="card grid gap-4"><form role="search" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto_auto] items-end"><Input label="Town, state or group" name="q" type="search" defaultValue={f.q} /><Select label="Level" name="level" blank="Any level" defaultValue={f.level} options={levels.map(l => [l.id, l.name])} />{near && <><input type="hidden" name="lat" value={f.lat} /><input type="hidden" name="lng" value={f.lng} /></>}<Select label="Distance" name="miles" defaultValue={f.miles ?? '50'} options={[[10, '10 miles'], [25, '25 miles'], [50, '50 miles'], [100, '100 miles'], [250, '250 miles']]} hint={near ? undefined : 'Used with Near me'} /><Check name="open" value="1" defaultChecked={!!f.open}>Has places</Check><button className="btn">Search</button></form><NearMe /></div>
      {pins.length > 0 && <GroupMap pins={pins} />}
      <p role="status" className="muted">{list.length} {list.length === 1 ? 'group' : 'groups'}{near && ' near you'}</p>
      {!list.length && <Empty action={<Link href="/start-a-group" className="btn">Start a group</Link>}>No group matches yet. You could be the one who begins it.</Empty>}
      <ul className="grid gap-6 md:grid-cols-2">{list.map(g => <li key={g.id} id={`group-${g.id}`} className="card grid gap-3 content-start scroll-mt-24"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl!">{g.name}</h2><span className="muted text-sm">{g.group_number}</span></div><p className="font-bold">{g.city}, {g.state}{g.away != null && `, about ${Math.round(g.away)} miles away`}</p><p>{g.description}</p><p className="muted">{g.meeting_schedule}</p><p className="flex flex-wrap gap-2">{levels.filter(l => g.level_ids?.includes(l.id)).map(l => <span key={l.id} className="tag">{l.name}</span>)}</p>{g.accepting_members && (g.open_places ?? 0) > 0 ? <Link className="btn w-fit" href={`/join/${g.id}`}>Request to join, {g.open_places} open</Link> : <p className="tag tag-sand w-fit">Not taking new members now</p>}<Link href={`/join/${g.id}/leader`} className="link w-fit">Offer to help lead</Link></li>)}</ul>
    </div></>
}
