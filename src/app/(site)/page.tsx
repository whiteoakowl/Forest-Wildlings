import Link from 'next/link'
import { MapPin, Tent } from 'lucide-react'
import { Woodland } from '@/components/brand'
import { BadgeCard, Emblem, ForestMasterPatch } from '@/components/badge'
import { LevelTrail, PillarGrid } from '@/components/levels'
import { When } from '@/components/local-time'
import { db } from '@/lib/supabase/server'
import { getAllLevels, getSettings } from '@/lib/content'

export default async function Home() {
  const s = await db()
  const picks = ['bird-watcher', 'beekeeping-awareness', 'campfire-safety', 'knot-tying', 'night-sky-explorer', 'pottery', 'tree-planter', 'weaving', 'vegetable-grower', 'soil-scientist', 'candle-making', 'basket-weaving']
  const [{ data: all }, { data: events }, levels, org] = await Promise.all([
    s.from('badges').select('slug, name, motif, artwork_path, badge_categories(color)').eq('status', 'published').order('name'),
    s.from('events').select('id, title, location, starts_at').is('group_id', null).eq('is_public', true).eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at').limit(3),
    getAllLevels(), getSettings(),
  ])
  const chosen = (all ?? []).filter(b => picks.includes(b.slug))
  const badges = [...chosen, ...(all ?? []).filter((b, i) => i % 9 === 4 && !picks.includes(b.slug))].slice(0, 12)
  // For search engines. Only what the site already says in public; the email appears once one is set in Organization Settings.
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? '', name = org?.name ?? 'Forest Wildlings', about = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': `${url}/#organization`, name, url, logo: `${url}/icons/icon-512.png`, slogan: 'Explore. Learn. Serve. Grow.', description: 'A national youth organization where children ages 2 to 18 grow through outdoor exploration, traditional skills, stewardship and service.', ...(org?.contact_email && { email: org.contact_email }) },
    { '@type': 'WebSite', '@id': `${url}/#website`, name, url, inLanguage: 'en', publisher: { '@id': `${url}/#organization` } }] }
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replaceAll('<', '\\u003c') }} />
    <section className="relative isolate overflow-hidden">
      <Woodland className="absolute inset-0 -z-10 w-full h-full" />
      <div className="wrap pt-14 pb-64 md:pt-20 md:pb-80 lg:pb-88">
        <div className="max-w-2xl grid gap-4">
          <h1 className="text-[clamp(2.5rem,7vw,4.25rem)]! font-extrabold">Forest Wildlings</h1>
          <p className="font-serif text-2xl md:text-3xl">Explore. Learn. Serve. Grow.</p>
          <p className="text-lg max-w-[46ch] font-semibold">A place for children from toddlers to teens to roam outdoors, learn old skills by hand and look after the world with friends.</p>
          <div className="flex flex-wrap gap-3"><Link href="/register" className="btn btn-clay text-lg">Join Forest Wildlings</Link><Link href="/groups" className="btn btn-line text-lg">Find a Group</Link></div>
        </div>
      </div>
    </section>
    <section className="band"><div className="wrap grid gap-8 lg:grid-cols-[1fr_1.1fr] items-center">
      <div className="grid gap-4"><h2 className="text-3xl!">Childhood belongs outdoors</h2><p className="text-lg">We believe children learn best when they can touch the bark, bake the bread and follow the question. Leaders prepare the place and keep it safe. Children choose, try, stumble and try again.</p><Link href="/philosophy" className="link w-fit">Read our philosophy</Link></div>
      <blockquote className="panel border-l-4 border-leaf rounded-l-none font-serif text-lg">To cultivate curiosity, independence, practical life skills, environmental stewardship, community service, and a lifelong love of the natural world through outdoor exploration, hands-on education, traditional skills, and meaningful experiences.</blockquote>
    </div></section>
    <section className="band bg-white"><div className="wrap grid gap-8"><h2 className="text-3xl!">Six pillars hold everything up</h2><PillarGrid link /></div></section>
    <section className="band bg-sand/55"><div className="wrap grid gap-8"><div className="grid gap-2 max-w-2xl"><h2 className="text-3xl!">One path, eight levels</h2><p>Seven are for children, who move on when they are ready, by what they have done and learned. Age and grade are only a guide. The eighth, Woodland Elders, is for adults.</p></div><LevelTrail /></div></section>
    <section className="band"><div className="wrap grid gap-8"><div className="flex flex-wrap items-end justify-between gap-4"><div className="grid gap-2 max-w-2xl"><h2 className="text-3xl!">Badges worth sewing on</h2><p>{all?.length ?? 0} original badges, each with Discover, Develop and Master stages.</p></div><Link href="/badges" className="btn btn-line">See every badge</Link></div><div className="grid-badges">{badges.map(b => <BadgeCard key={b.slug} b={b} />)}</div></div></section>
    <section className="band bg-white"><div className="wrap grid gap-8"><div className="grid gap-2 max-w-2xl"><h2 className="text-3xl!">A guidebook for every level</h2><p>Stories from Lanternroot Hollow, nature studies, projects and journal prompts, written for each age.</p></div>
      <ul className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-8">{levels.map(l => <li key={l.id}><Link href="/guidebooks" className="block rounded-r-xl rounded-l-sm p-3 aspect-[3/4] shadow-soft text-center content-center grid justify-items-center gap-2 border-l-8 border-black/25" style={{ background: `color-mix(in srgb, ${l.color} 26%, white)` }}><Emblem motif={l.motif} color={l.color} size={68} /><strong className="font-serif leading-tight">{l.name}</strong><span className="text-sm">Guidebook</span></Link></li>)}</ul></div></section>
    <section className="band bg-deep text-white"><div className="wrap grid gap-8 md:grid-cols-[auto_1fr] items-center"><ForestMasterPatch size={190} /><div className="grid gap-4 max-w-2xl"><h2 className="text-3xl!">Service that leaves something behind</h2><p className="text-lg text-white/90">Wildlings plant, mend, carry and care. Every group joins the yearly Great Forest Project, and approved hours stay on a child’s record for life. At the end of the path waits our highest honor, the Forest Master Award.</p><div className="flex flex-wrap gap-3"><Link href="/traditions" className="btn btn-line">Our traditions</Link><Link href="/forest-master" className="btn btn-line">The Forest Master Award</Link></div></div></div></section>
    <section className="band"><div className="wrap grid gap-6 md:grid-cols-2">
      <div className="card grid gap-3 content-start justify-items-start"><MapPin className="text-forest" size={32} aria-hidden /><h2>Find a Group</h2><p>Search by town, distance, age level and open places.</p><Link href="/groups" className="btn">Search groups</Link></div>
      <div className="card grid gap-3 content-start justify-items-start"><Tent className="text-forest" size={32} aria-hidden /><h2>Start a Group</h2><p>Bring Forest Wildlings to your community with a full curriculum and support behind you.</p><Link href="/start-a-group" className="btn btn-line">How it works</Link></div>
    </div></section>
    {!!events?.length && <section className="band bg-pale"><div className="wrap grid gap-6"><h2 className="text-3xl!">Coming up</h2><ul className="grid-auto">{events.map(e => <li key={e.id} className="card"><h3>{e.title}</h3><p className="muted"><When at={e.starts_at} /></p><p>{e.location}</p></li>)}</ul><Link href="/events" className="link w-fit">All public events</Link></div></section>}
  </>)
}
