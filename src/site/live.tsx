// Blocks that show what is in the database right now, such as badges and events.
import 'server-only'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { contact } from '@/app/actions/public'
import { InstallButton } from '@/components/app-support'
import { BadgeCard, Emblem } from '@/components/badge'
import { Form } from '@/components/form'
import { Human } from '@/components/human'
import { LevelTrail, PillarGrid } from '@/components/levels'
import { When } from '@/components/local-time'
import { Area, Input, Select } from '@/components/ui'
import { getViewer, homeFor } from '@/lib/auth'
import { getAllLevels, getPillars, getSettings } from '@/lib/content'
import { db } from '@/lib/supabase/server'

const picks = ['bird-watcher', 'beekeeping-awareness', 'campfire-safety', 'knot-tying', 'night-sky-explorer', 'pottery', 'tree-planter', 'weaving', 'vegetable-grower', 'soil-scientist', 'candle-making', 'basket-weaving']

/** Each returns null when there is nothing to show, so no empty space is left on the page. */
export const live: Record<string, () => Promise<ReactNode>> = {
  Pillars: async () => <PillarGrid link />,
  PillarBadges: async () => {
    const [pillars, { data }] = await Promise.all([getPillars(), (await db()).from('badges').select('slug, name, motif, artwork_path, pillar_key, badge_categories(color)').eq('status', 'published').order('name')])
    return <div className="grid gap-14">{pillars.map(p => { const b = (data ?? []).filter(x => x.pillar_key === p.key); return <section key={p.key} className="grid gap-4"><div className="flex flex-wrap justify-between gap-2 items-end"><h2>{p.name}</h2><Link className="link" href={`/badges?pillar=${p.key}`}>All {b.length} {p.name} badges</Link></div><div className="grid-badges">{b.slice(0, 6).map(x => <BadgeCard key={x.slug} b={x} />)}</div></section> })}</div>
  },
  LevelTrail: async () => <LevelTrail />,
  LevelList: async () => <div className="grid gap-6">{(await getAllLevels()).map(l => <article key={l.id} className="card grid sm:grid-cols-[auto_1fr] gap-6 items-start"><Emblem motif={l.motif} color={l.color} size={108} /><div className="grid gap-2"><h2>{l.name}</h2><p className="muted font-bold">{l.grades}</p><p className="font-serif text-lg">{l.tagline}</p><p>{l.description}</p><Link className="link w-fit" href={`/levels/${l.slug}`}>Inside {l.name}</Link></div></article>)}</div>,
  BadgeShow: async () => {
    const { data: all } = await (await db()).from('badges').select('slug, name, motif, artwork_path, badge_categories(color)').eq('status', 'published').order('name')
    const chosen = (all ?? []).filter(b => picks.includes(b.slug)), badges = [...chosen, ...(all ?? []).filter((b, i) => i % 9 === 4 && !picks.includes(b.slug))].slice(0, 12)
    return badges.length ? <div className="grid gap-8"><p className="max-w-2xl">{all!.length} original badges, each with Discover, Develop and Master stages.</p><div className="grid-badges">{badges.map(b => <BadgeCard key={b.slug} b={b} />)}</div></div> : null
  },
  BookShelf: async () => <ul className="grid gap-4 grid-cols-2 md:grid-cols-4 lg:grid-cols-8">{(await getAllLevels()).map(l => <li key={l.id}><Link href="/guidebooks" className="block rounded-r-xl rounded-l-sm p-3 aspect-[3/4] shadow-soft text-center content-center grid justify-items-center gap-2 border-l-8 border-black/25" style={{ background: `color-mix(in srgb, ${l.color} 26%, white)` }}><Emblem motif={l.motif} color={l.color} size={68} /><strong className="font-serif leading-tight">{l.name}</strong><span className="text-sm">Guidebook</span></Link></li>)}</ul>,
  BookCovers: async () => <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{(await getAllLevels()).map(l => <li key={l.id} className="grid gap-3 content-start"><div className="rounded-r-2xl rounded-l-sm aspect-[3/4] shadow-soft p-6 grid justify-items-center content-between text-center border-l-[14px] border-black/20" style={{ background: `color-mix(in srgb, ${l.color} 26%, white)` }}><span className="font-serif font-bold">Forest Wildlings</span><Emblem motif={l.motif} color={l.color} size={130} /><strong className="font-serif text-xl leading-tight">{l.name} Guidebook</strong></div><p className="font-serif">{l.tagline}</p></li>)}</ul>,
  NextEvents: async () => {
    const { data: events } = await (await db()).from('events').select('id, title, location, starts_at').is('group_id', null).eq('is_public', true).eq('status', 'scheduled').gte('starts_at', new Date().toISOString()).order('starts_at').limit(3)
    return events?.length ? <section className="band bg-pale"><div className="wrap grid gap-6"><h2 className="text-3xl!">Coming up</h2><ul className="grid-auto">{events.map(e => <li key={e.id} className="card"><h3>{e.title}</h3><p className="muted"><When at={e.starts_at} /></p><p>{e.location}</p></li>)}</ul><Link href="/events" className="link w-fit">All public events</Link></div></section> : null
  },
  Traditions: async () => <div className="grid gap-8 md:grid-cols-2">{(await (await db()).from('traditions').select('*').order('position')).data?.map(t => <article key={t.id} className="card grid gap-2 content-start"><p className="muted font-bold">{t.season}</p><h2>{t.name}</h2><p className="font-serif text-lg">{t.summary}</p><p>{t.description}</p></article>)}</div>,
  AwardSteps: async () => <ol className="grid gap-6 md:grid-cols-2">{(await (await db()).from('award_requirements').select('*').order('id')).data?.map((r, i) => <li key={r.id} className="card flex gap-4"><span className="font-serif text-3xl text-forest w-8">{i + 1}</span><div><h2 className="text-lg! mb-1">{r.title}</h2><p>{r.description}</p></div></li>)}</ol>,
  SourceLinks: async () => {
    const { data } = await (await db()).from('research_sources').select('id, title, author, url').eq('review_status', 'reviewed').order('author')
    return data?.length ? <ul className="ticks">{data.map(r => <li key={r.id}><a className="link" href={r.url} rel="noopener">{r.title}</a>, {r.author}</li>)}</ul> : null
  },
  SourceCards: async () => {
    const { data } = await (await db()).from('research_sources').select('*').order('title')
    return data?.length ? <ul className="grid gap-4 md:grid-cols-2">{data.map(r => <li key={r.id} className="card p-5!"><h3><a className="hover:underline" href={r.url} rel="noopener">{r.title}</a></h3><p className="muted">{r.author}</p><p className="mt-2">{r.ideas}</p>{r.review_status === 'to_review' && <p className="tag tag-clay mt-2">Not yet reviewed</p>}</li>)}</ul> : null
  },
  ContactForm: async () => <Form action={contact} submit="Send message" reset><div className="grid gap-4 sm:grid-cols-2"><Input label="Your name" name="name" autoComplete="name" required /><Input label="Email" name="email" type="email" autoComplete="email" required /></div><Select label="About" name="topic" options={['Joining a group', 'Starting a group', 'Membership or an order', 'Accessibility', 'Privacy', 'Something else'].map(t => [t, t])} /><Area label="Message" name="body" required minLength={10} maxLength={4000} /><Human /></Form>,
  ContactEmail: async () => { const org = await getSettings(); return org.contact_email ? <p>Email: <a className="link" href={`mailto:${org.contact_email}`}>{org.contact_email}</a></p> : null },
  InstallApp: async () => <div><InstallButton /></div>,
  PortalButton: async () => { const me = await getViewer(); return me ? <Link className="btn w-fit" href={homeFor(me)}>Open my portal</Link> : <Link className="btn w-fit" href="/register">Join to read the guidebooks</Link> },
}
