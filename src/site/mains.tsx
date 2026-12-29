// The working part of pages that do something: searches, lists and applications.
import 'server-only'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { ShoppingBasket } from 'lucide-react'
import { addToCart, startMembership } from '@/app/actions/commerce'
import { applyForGroup } from '@/app/actions/public'
import { BadgeCard, Patch } from '@/components/badge'
import { Form } from '@/components/form'
import GroupMap from '@/components/group-map'
import { When } from '@/components/local-time'
import { NearMe } from '@/components/near-me'
import { ProductImage } from '@/components/product-image'
import { Area, Card, Check, Empty, Input, LevelChecks, Select, Status } from '@/components/ui'
import { getViewer } from '@/lib/auth'
import { getLevels, getPillars, getSettings } from '@/lib/content'
import { eventKinds, money, stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'

export type Filters = Record<string, string>
type Main = (f: Filters, edit?: boolean) => Promise<ReactNode>
const miles = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 7918 * Math.asin(Math.sqrt(h)) }
const per = { month: 'a month', year: 'a year', once: 'one time' } as Record<string, string>

const badges: Main = async (f) => {
  const s = await db()
  let q = s.from('badges').select('slug, name, motif, artwork_path, category_id, badge_categories(color)').eq('status', 'published').order('name')
  if (/^[1-7]$/.test(f.level ?? '')) q = q.contains('level_ids', [Number(f.level)])
  if (f.pillar) q = q.eq('pillar_key', f.pillar)
  if (/^\d+$/.test(f.category ?? '')) q = q.eq('category_id', Number(f.category))
  if (f.q) q = q.ilike('name', `%${f.q.replace(/[%_\\]/g, '')}%`)
  const [{ data }, { data: cats }, levels, pillars] = await Promise.all([q, s.from('badge_categories').select('*').order('id'), getLevels(), getPillars()])
  return <div className="grid gap-10">
      <form className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto] items-end" role="search"><Input label="Search" name="q" type="search" defaultValue={f.q} /><Select label="Level" name="level" blank="All levels" defaultValue={f.level} options={levels.map(l => [l.id, l.name])} /><Select label="Pillar" name="pillar" blank="All pillars" defaultValue={f.pillar} options={pillars.map(p => [p.key, p.name])} /><Select label="Category" name="category" blank="All categories" defaultValue={f.category} options={(cats ?? []).map(c => [c.id, c.name])} /><button className="btn">Show badges</button></form>
      <p role="status" className="muted">{data?.length ?? 0} badges</p>
      {!data?.length && <Empty action={<Link className="link" href="/badges">Clear the filters</Link>}>No badge matches those choices.</Empty>}
      {cats?.map(c => { const b = (data ?? []).filter(x => x.category_id === c.id); return b.length > 0 && <section key={c.id} className="grid gap-4"><div><h2>{c.name}</h2><p className="muted">{c.description}</p></div><div className="grid-badges">{b.map(x => <BadgeCard key={x.slug} b={x} />)}</div></section> })}
    </div>
}

const groups: Main = async (f, edit) => {
  const [{ data }, levels] = await Promise.all([(await db()).from('group_directory').select('*').order('name'), getLevels()])
  const lat = Number(f.lat), lng = Number(f.lng), near = !!f.lat && !!f.lng && Number.isFinite(lat) && Number.isFinite(lng), q = (f.q ?? '').trim().toLowerCase()
  const list = (data ?? []).map(g => ({ ...g, away: near && g.latitude != null && g.longitude != null ? miles(lat, lng, g.latitude, g.longitude) : null }))
    .filter(g => (!q || `${g.name} ${g.city} ${g.state} ${g.region ?? ''}`.toLowerCase().includes(q)) && (!f.level || g.level_ids?.includes(Number(f.level))) && (!f.open || (g.accepting_members && (g.open_places ?? 0) > 0)) && (!near || (g.away != null && g.away <= (Number(f.miles) || 50))))
    .sort((a, b) => (a.away ?? 0) - (b.away ?? 0))
  const pins = list.filter(g => g.latitude != null && g.longitude != null).map(g => ({ id: g.id!, name: g.name!, city: g.city!, state: g.state!, lat: g.latitude!, lng: g.longitude! }))
  return <div className="grid gap-8">
      <div className="card grid gap-4"><form role="search" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto_auto] items-end"><Input label="Town, state or group" name="q" type="search" defaultValue={f.q} /><Select label="Level" name="level" blank="Any level" defaultValue={f.level} options={levels.map(l => [l.id, l.name])} />{near && <><input type="hidden" name="lat" value={f.lat} /><input type="hidden" name="lng" value={f.lng} /></>}<Select label="Distance" name="miles" defaultValue={f.miles ?? '50'} options={[[10, '10 miles'], [25, '25 miles'], [50, '50 miles'], [100, '100 miles'], [250, '250 miles']]} hint={near ? undefined : 'Used with Near me'} /><Check name="open" value="1" defaultChecked={!!f.open}>Has places</Check><button className="btn">Search</button></form><NearMe /></div>
      {pins.length > 0 && !edit && <GroupMap pins={pins} />}
      <p role="status" className="muted">{list.length} {list.length === 1 ? 'group' : 'groups'}{near && ' near you'}</p>
      {!list.length && <Empty action={<Link href="/start-a-group" className="btn">Start a group</Link>}>No group matches yet. You could be the one who begins it.</Empty>}
      <ul className="grid gap-6 md:grid-cols-2">{list.map(g => <li key={g.id} id={`group-${g.id}`} className="card grid gap-3 content-start scroll-mt-24"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl!">{g.name}</h2><span className="muted text-sm">{g.group_number}</span></div><p className="font-bold">{g.city}, {g.state}{g.away != null && `, about ${Math.round(g.away)} miles away`}</p><p>{g.description}</p><p className="muted">{g.meeting_schedule}</p><p className="flex flex-wrap gap-2">{levels.filter(l => g.level_ids?.includes(l.id)).map(l => <span key={l.id} className="tag">{l.name}</span>)}</p>{g.accepting_members && (g.open_places ?? 0) > 0 ? <Link className="btn w-fit" href={`/join/${g.id}`}>Request to join, {g.open_places} open</Link> : <p className="tag tag-sand w-fit">Not taking new members now</p>}<Link href={`/join/${g.id}/leader`} className="link w-fit">Offer to help lead</Link></li>)}</ul>
    </div>
}

const start: Main = async () => {
  const [me, levels, org] = await Promise.all([getViewer(), getLevels(), getSettings()])
  const { data: mine } = me && !me.isChild ? await (await db()).from('group_applications').select('*').eq('applicant_id', me.id).order('created_at', { ascending: false }) : { data: [] }
  return <div className="grid gap-10">
    {!!mine?.length && <Card title="Your applications"><ul className="grid gap-3">{mine.map(a => <li key={a.id} className="flex flex-wrap gap-3 items-center"><strong>{a.group_name}</strong><Status s={a.status} />{a.review_note && <span>{a.review_note}</span>}</li>)}</ul></Card>}
    {!org.group_registration_open ? <p className="panel">Group registration is closed for the moment. Please write to us and we will tell you when it opens.</p> : me?.isChild ? <p className="panel">Group applications are for adults.</p> : !me ? <div className="card grid gap-3 justify-items-start"><h2>First, create an adult account</h2><p>We link the application to your account so you can follow it.</p><div className="flex flex-wrap gap-3"><Link className="btn" href="/register?next=/start-a-group">Create account</Link><Link className="btn btn-line" href="/login?next=/start-a-group">Log in</Link></div></div> :
      <Card title="Group application"><Form action={applyForGroup} submit="Send application" className="grid gap-5 max-w-3xl"><div className="grid gap-4 sm:grid-cols-2"><Input label="Proposed group name" name="group_name" required maxLength={120} /><Input label="Children you expect" name="expected_members" type="number" min={4} max={200} defaultValue={12} required /><Input label="City or town" name="city" required /><Input label="State" name="state" required /><Input label="Contact email" name="contact_email" type="email" defaultValue={me.email} required /><Input label="Contact phone" name="contact_phone" type="tel" defaultValue={me.phone} required /></div><Area label="Tell us about the group and yourself" name="description" hint="Who is it for, where would you meet, and what experience do you bring?" required minLength={40} /><Input label="Assistant leaders" name="assistant_leaders" hint="Names of adults who would help. Each will need an account and screening." /><Input label="When would you meet?" name="meeting_schedule" placeholder="Saturdays, 9:30 to 11:30" required /><LevelChecks levels={levels} /><blockquote className="panel">{org.safeguarding_statement}</blockquote><Check name="agreed_standards" required>We will follow the organization standards and the official curriculum.</Check><Check name="agreed_safeguarding" required>We agree to background screening and the safeguarding rules, including two screened adults at every meeting.</Check></Form></Card>}
  </div>
}

const events: Main = async () => {
  const s = await db(), now = new Date().toISOString()
  const [{ data }, { data: news }] = await Promise.all([s.from('events').select('*').is('group_id', null).eq('is_public', true).gte('ends_at', now).order('starts_at'), s.from('posts').select('*').is('group_id', null).eq('is_public', true).order('created_at', { ascending: false }).limit(6)])
  return <div className="grid gap-12">{data?.length ? <ul className="grid gap-6 md:grid-cols-2">{data.map(e => <li key={e.id} className="card grid gap-2 content-start"><p><span className="tag">{eventKinds[e.kind]}</span> {e.status === 'cancelled' && <span className="tag tag-clay">Cancelled</span>}</p><h2 className="text-xl!">{e.title}</h2><p className="font-bold"><When at={e.starts_at} end={e.ends_at} /></p><p>{e.location}</p><p className="whitespace-pre-line">{e.description}</p></li>)}</ul> : <Empty>No public events are planned just now. New dates appear here as soon as they are set.</Empty>}
    {!!news?.length && <section className="grid gap-4"><h2>Organization news</h2><ul className="grid gap-4 md:grid-cols-2">{news.map(p => <li key={p.id} className="card"><h3>{p.title}</h3><p className="muted text-sm mb-2"><When at={p.created_at} dateOnly /></p><p className="whitespace-pre-line">{p.body}</p></li>)}</ul></section>}</div>
}

const shop: Main = async (f) => {
  const category = f.category, me = await getViewer(), s = await db()
  const [{ data: cats }, { data }, { data: earned }] = await Promise.all([s.from('product_categories').select('*').order('id'), s.from('products').select('*, product_categories(slug, name), product_variants(*)').eq('status', 'active').order('name'), me?.familyId ? s.from('earned_badges').select('id, badge_id, badge_name, stage, badges(motif, badge_categories(color)), children!inner(first_name, family_id)').eq('children.family_id', me.familyId).eq('patch_status', 'eligible') : Promise.resolve({ data: [] })])
  const list = (data ?? []).filter(p => !p.badge_id && (!category || p.product_categories?.slug === category) && p.product_variants.some(v => v.active)), patches = (data ?? []).filter(p => p.badge_id)
  return <div className="grid gap-10">
    <div className="flex flex-wrap justify-between gap-4"><nav aria-label="Categories" className="flex flex-wrap gap-2">{[{ slug: '', name: 'Everything' }, ...(cats ?? [])].map(c => <Link key={c.slug} className={`btn btn-sm ${(category ?? '') === c.slug ? '' : 'btn-line'}`} aria-current={(category ?? '') === c.slug ? 'page' : undefined} href={c.slug ? `/shop?category=${c.slug}` : '/shop'}>{c.name}</Link>)}</nav>{me && !me.isChild && <Link className="btn btn-line btn-sm" href="/cart"><ShoppingBasket size={18} aria-hidden />Basket</Link>}</div>
    {(!category || category === 'patches') && <section className="grid gap-4"><h2>Earned patches</h2>{!me || me.isChild ? <p className="muted">{me ? 'Ask your parent to order your patches.' : <><Link className="link" href="/login?next=/shop?category=patches">Log in</Link> as a parent to order patches your child has earned.</>}</p> : earned?.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{earned.map(e => { const v = patches.find(p => p.badge_id === e.badge_id)?.product_variants.find(x => x.active); return <li key={e.id} className="card grid gap-3 justify-items-center text-center"><Patch motif={e.badges?.motif ?? 'leaf'} color={e.badges?.badge_categories?.color} stage={e.stage} size={110} /><h3>{e.badge_name}</h3><p className="muted">{stages[e.stage]}, earned by {e.children.first_name}</p>{v && v.stock > 0 ? <><strong>{money(v.price_cents)}</strong><Form action={addToCart} hidden={{ variant: v.id, earned: e.id }} submit="Add to basket" small /></> : <p className="tag tag-sand">Patch not in stock yet</p>}</li> })}</ul> : <p className="muted">No patches are waiting to be ordered.</p>}</section>}
    {list.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map(p => { const prices = p.product_variants.filter(v => v.active).map(v => v.price_cents), lo = Math.min(...prices); return <li key={p.id}><Link href={`/shop/${p.slug}`} className="card block p-4! hover:border-forest"><ProductImage path={p.image_path} category={p.product_categories?.slug} /><h2 className="text-lg! mt-3">{p.name}</h2><p>{new Set(prices).size > 1 && 'From '}<strong>{money(lo)}</strong></p>{p.product_variants.every(v => v.stock < 1) && <p className="tag tag-sand">Sold out</p>}</Link></li> })}</ul> : category !== 'patches' && <Empty>The shelves are being stocked. Please look again soon.</Empty>}</div>
}

const pricing: Main = async () => {
  const [{ data }, me] = await Promise.all([(await db()).from('membership_plans').select('*').eq('active', true).order('price_cents'), getViewer()])
  const block = (aud: string, title: string, text: string) => { const plans = (data ?? []).filter(p => p.audience === aud); return <section className="grid gap-5"><div><h2>{title}</h2><p className="muted">{text}</p></div>{plans.length ? <ul className="grid gap-6 md:grid-cols-3">{plans.map(p => <li key={p.id} className="card grid gap-3 content-start"><h3>{p.name}</h3><p><strong className="font-serif text-3xl">{money(p.price_cents)}</strong> {per[p.billing]}</p><p>{p.description}</p>{me && !me.isChild ? <Form action={startMembership} hidden={{ plan: p.id }} submit="Choose this plan" /> : !me && <Link className="btn w-fit" href="/login?next=/pricing">Log in to choose</Link>}</li>)}</ul> : <Empty action={<Link className="link" href="/contact">Ask us</Link>}>Prices have not been announced yet.</Empty>}</section> }
  return <div className="grid gap-14">{block('family', 'Family membership', 'One membership covers all the children in a family.')}{block('group', 'Group registration', 'Paid by a group leader when a group is approved.')}</div>
}

export const mains: Record<string, Main> = { '/badges': badges, '/groups': groups, '/start-a-group': start, '/events': events, '/shop': shop, '/pricing': pricing }
