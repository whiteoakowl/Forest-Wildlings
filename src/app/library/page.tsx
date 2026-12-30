import Link from 'next/link'
import { Download, Printer } from 'lucide-react'
import { bookImage, Motif } from '@/components/book'
import { childNav, familyNav, Shell } from '@/components/shell'
import { Empty, PageHead, Select } from '@/components/ui'
import { requireViewer } from '@/lib/auth'
import { getAllLevels, getLevels } from '@/lib/content'
import { bookArt, bookKinds } from '@/lib/markup'
import { db } from '@/lib/supabase/server'
/* eslint-disable @next/next/no-img-element -- book pictures are private and already small */
export const metadata = { title: 'Library', robots: { index: false } }
export default async function Library({ searchParams }: { searchParams: Promise<{ level?: string; kind?: string }> }) {
  const me = await requireViewer(), f = await searchParams, levels = await (me.isChild ? getLevels() : getAllLevels()), level = me.isChild && f.level === undefined ? String(me.child?.level_id ?? '') : f.level
  const { data } = await (await db()).from('guidebooks').select('*, levels(name, color)').eq('status', 'published').order('level_id', { nullsFirst: false }).order('title')
  const books = (data ?? []).filter(b => (!level || !b.level_id || b.level_id === Number(level)) && (!f.kind || b.kind === f.kind) && !(me.isChild && b.audience !== 'child'))
  return <Shell me={me} big={me.isChild && (me.child?.level_id ?? 9) <= 2} name={me.isChild ? 'My journey' : 'Library'} nav={me.isChild ? childNav : familyNav}><PageHead title={me.isChild ? 'My Guidebook and printables' : 'Guidebooks and printables'}>Read on screen, or open the PDF to print or save it.</PageHead>
    <form className="card p-4! grid gap-4 sm:grid-cols-[1fr_1fr_auto] items-end mb-8"><Select label="Level" name="level" blank="All levels" defaultValue={level} options={levels.map(l => [l.id, l.name])} /><Select label="Kind" name="kind" blank="Everything" defaultValue={f.kind} options={Object.entries(bookKinds).filter(([k]) => k === 'badge_workbook' || data?.some(b => b.kind === k && (!me.isChild || b.audience === 'child')))} /><button className="btn">Show</button></form>
    {(!f.kind || f.kind === 'badge_workbook') && <section className="card mb-10 grid gap-3 justify-items-start"><h2>Badge booklets</h2><p className="max-w-[70ch]">Every badge has its own booklet to print, with work for each level.</p><Link className="btn" href={me.isChild ? '/journey/badges' : level ? `/badges?level=${level}` : '/badges'}>Choose a badge</Link></section>}
    {Object.entries(bookKinds).map(([k, t]) => { const list = k === 'badge_workbook' ? [] : books.filter(b => b.kind === k); return !!list.length && <section key={k} className="mb-10"><h2 className="mb-4">{t}</h2><ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map(b => <li key={b.id} className="card p-4! flex gap-4">{b.cover_path ? <img src={bookImage(b.cover_path)} alt="" className="rounded-lg w-[68px] h-[88px] object-cover shrink-0" /> : <div className="rounded-lg p-2 h-fit" style={{ background: `color-mix(in srgb, ${b.levels?.color ?? '#729872'} 22%, white)` }}><Motif name={bookArt[b.kind]} size={52} /></div>}<div className="grid gap-2 content-start"><h3><Link className="hover:underline" href={`/library/${b.slug}`}>{b.title}</Link></h3><p className="text-sm muted">{b.summary}</p><p className="flex flex-wrap gap-2"><a className="btn btn-sm btn-line" href={`/api/pdf/book/${b.slug}`} target="_blank" aria-label={`Open ${b.title} as PDF to print`}><Printer size={16} aria-hidden />Print</a><a className="btn btn-sm btn-line" href={`/api/pdf/book/${b.slug}?download`} aria-label={`Download ${b.title}`}><Download size={16} aria-hidden />Save</a></p></div></li>)}</ul></section> })}{!books.length && f.kind !== 'badge_workbook' && <Empty>No books match.</Empty>}</Shell>
}
