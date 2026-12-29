import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { LevelTrail } from '@/components/levels'
import { Emblem } from '@/components/badge'
import { getAllLevels } from '@/lib/content'
export const metadata = { title: 'Our Levels', description: 'From Littles Wildlings to Forest Guardians: seven levels for ages 2 to 18, and Woodland Elders for adults.' }
export default async function Levels() {
  return <><Hero title="Our Levels">A child begins hand in hand with a grown-up and ends by leading others down the trail. Adults have a path of their own.</Hero><div className="wrap band grid gap-12"><LevelTrail /><div className="grid gap-6">{(await getAllLevels()).map(l => <article key={l.id} className="card grid sm:grid-cols-[auto_1fr] gap-6 items-start"><Emblem motif={l.motif} color={l.color} size={108} /><div className="grid gap-2"><h2>{l.name}</h2><p className="muted font-bold">{l.grades}</p><p className="font-serif text-lg">{l.tagline}</p><p>{l.description}</p><Link className="link w-fit" href={`/levels/${l.slug}`}>Inside {l.name}</Link></div></article>)}</div></div></>
}
