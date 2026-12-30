import Link from 'next/link'
import { Emblem, Patch } from './badge'
import { getAllLevels, getLevels, getPillars } from '@/lib/content'

const pillarArt: Record<string, [string, string]> = { explore: ['compass', '#4F7C8A'], cultivate: ['sprout', '#5F8460'], create: ['yarn', '#A5664A'], protect: ['shield', '#3F6B52'], grow: ['mountain', '#7A5F86'], serve: ['hands', '#B07D2E'] }
/** The trail of levels. `current` marks where a child is, and then only the levels for children are shown. */
export async function LevelTrail({ current }: { current?: number | null }) {
  const levels = await (current == null ? getAllLevels() : getLevels())
  return (
    <ol className={`grid gap-3 grid-cols-2 sm:grid-cols-3 relative ${current == null ? 'lg:grid-cols-7' : 'lg:grid-cols-6'}`}>
      {levels.map(l => {
        const here = l.id === current, ahead = current != null && l.id > current
        return <li key={l.id} className={here ? 'lg:-translate-y-2' : ''}><Link href={`/levels/${l.slug}`} aria-current={here ? 'step' : undefined} className={`grid justify-items-center text-center gap-1 rounded-2xl p-3 h-full content-start ${here ? 'bg-white shadow-soft border-2 border-forest' : 'hover:bg-white/70'} ${ahead ? 'opacity-70' : ''}`}><Emblem art={l.artwork_path} motif={l.motif} color={l.color} size={here ? 124 : 112} /><strong className="font-serif leading-tight">{l.name}</strong><span className="muted text-sm">{here ? 'You are here' : l.grades}</span>{l.mascot && <span className="text-sm">{l.mascot}</span>}</Link></li>
      })}
    </ol>)
}
export async function PillarGrid({ link }: { link?: boolean }) {
  return <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{(await getPillars()).map(p => <li key={p.key} className="flex gap-4 items-center"><Patch motif={pillarArt[p.key][0]} color={pillarArt[p.key][1]} size={84} /><div><h3>{link ? <Link className="hover:underline" href={`/badges?pillar=${p.key}`}>{p.name}</Link> : p.name}</h3><p className="muted">{p.description}</p></div></li>)}</ul>
}
