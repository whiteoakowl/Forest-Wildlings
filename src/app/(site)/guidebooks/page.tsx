import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { Emblem } from '@/components/badge'
import { List } from '@/components/ui'
import { getViewer, homeFor } from '@/lib/auth'
import { getAllLevels } from '@/lib/content'
export const metadata = { title: 'Guidebooks', description: 'An illustrated guidebook for every Forest Wildlings level, from ages 2 to 18, and one for adults.' }
export default async function Guidebooks() {
  const [levels, me] = await Promise.all([getAllLevels(), getViewer()])
  return <><Hero title="Guidebooks">Each level has its own book, set in Lanternroot Hollow, where a different guide waits at every bend of the trail.</Hero><div className="wrap band grid gap-12">
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{levels.map(l => <li key={l.id} className="grid gap-3 content-start"><div className="rounded-r-2xl rounded-l-sm aspect-[3/4] shadow-soft p-6 grid justify-items-center content-between text-center border-l-[14px] border-black/20" style={{ background: `color-mix(in srgb, ${l.color} 26%, white)` }}><span className="font-serif font-bold">Forest Wildlings</span><Emblem motif={l.motif} color={l.color} size={130} /><strong className="font-serif text-xl leading-tight">{l.name} Guidebook</strong></div><p className="font-serif">{l.tagline}</p></li>)}</ul>
    <div className="grid gap-6 md:grid-cols-2"><section className="card"><h2 className="mb-3">Inside every guidebook</h2><List className="sm:grid-cols-2" items={['An original welcome story', 'About your level', 'Our philosophy and promises', 'Nature study', 'Seasonal activities', 'Outdoor adventures', 'Useful everyday skills', 'Traditional crafts', 'Garden and farm', 'Caring for wild places', 'Service', 'Badges on this path', 'Challenges and projects', 'Journal prompts and reflection']} /></section><section className="card"><h2 className="mb-3">Leader guides</h2><p className="mb-4">Approved leaders also receive a guide for each children’s level with objectives, timed activities, materials, safety notes, ways to adapt and fair badge assessment.</p><p>{me ? <Link className="btn" href={homeFor(me)}>Open my portal</Link> : <Link className="btn" href="/register">Join to read the guidebooks</Link>}</p></section></div></div></>
}
