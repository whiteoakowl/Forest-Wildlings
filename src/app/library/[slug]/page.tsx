import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Download, Printer } from 'lucide-react'
import { markChapter } from '@/app/actions/family'
import { BookText } from '@/components/book'
import { Form } from '@/components/form'
import { childNav, familyNav, Shell } from '@/components/shell'
import { PageHead } from '@/components/ui'
import { requireViewer } from '@/lib/auth'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Book({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ c?: string }> }) {
  const me = await requireViewer(), { slug } = await params, { c } = await searchParams, s = await db()
  const { data: b } = await s.from('guidebooks').select('*, levels(id, name), guidebook_sections(*)').eq('slug', slug).maybeSingle()
  if (!b) { const { count } = await s.from('guidebooks').select('id', { count: 'exact', head: true }).neq('level_id', 8); if (!count) redirect('/library'); notFound() }
  const parts = b.guidebook_sections.sort((x, y) => Number(y.for_leaders) - Number(x.for_leaders) || x.position - y.position), lead = parts.filter(x => x.for_leaders).length, i = Math.min(parts.length - 1, Math.max(0, Number(c) - 1 || 0)), p = parts[i]
  if (!p) notFound()
  const { data: done } = me.child ? await s.from('guidebook_progress').select('section_id').eq('child_id', me.child.id) : { data: [] }, read = new Set(done?.map(d => d.section_id)), link = (n: number) => `/library/${slug}?c=${n + 1}`
  return <Shell me={me} name={me.isChild ? 'My journey' : 'Library'} nav={me.isChild ? childNav : familyNav}><PageHead title={b.title} action={<div className="flex gap-2 no-print"><a className="btn btn-sm" href={`/api/pdf/book/${slug}`} target="_blank"><Printer size={16} aria-hidden />Open to print</a><a className="btn btn-sm btn-line" href={`/api/pdf/book/${slug}?download`}><Download size={16} aria-hidden />Save PDF</a></div>}>{b.edition}. {b.reviewed_by && b.reviewed_on ? `Reviewed by ${b.reviewed_by}, ${day(b.reviewed_on)}.` : !me.isChild && 'Awaiting review by an educator or outdoor specialist.'}</PageHead>
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr] items-start"><details className="card p-4! lg:sticky lg:top-24 no-print" open={parts.length < 8}><summary className="font-serif font-bold min-h-9">Chapters</summary><ol className="grid mt-2 max-h-[60vh] overflow-auto">{parts.map((x, n) => <li key={x.id}>{lead > 0 && (n === 0 || n === lead) && <p className="font-bold mt-3 mb-1 px-2 text-clay">{n < lead ? 'For leaders' : 'For everyone'}</p>}<Link className={`block rounded-lg px-2 py-2 ${n === i ? 'bg-soft font-bold' : 'hover:bg-pale'}`} aria-current={n === i ? 'true' : undefined} href={link(n)}>{n < lead ? n + 1 : n - lead + 1}. {x.title}{read.has(x.id) && ' ✓'}</Link></li>)}</ol></details>
      <article className="card">{p.for_leaders && <p className="tag tag-clay w-fit mb-3">For leaders. Families and children do not see this chapter.</p>}<h2 className="mb-5">{p.title}</h2><BookText body={p.body} big={(b.level_id ?? 9) <= 2} />{me.child && <div className="mt-8 no-print"><Form key={p.id} action={markChapter} hidden={{ child_id: me.child.id, section_id: p.id, done: !read.has(p.id) }} submit={read.has(p.id) ? 'Mark as not finished' : 'I finished this chapter'} tone={read.has(p.id) ? 'line' : undefined} /></div>}<nav aria-label="Chapters" className="flex justify-between gap-3 mt-8 border-t border-soft pt-5 no-print">{i > 0 ? <Link className="btn btn-line" href={link(i - 1)}>Back</Link> : <span />}{i < parts.length - 1 && <Link className="btn" href={link(i + 1)}>Next chapter</Link>}</nav></article></div></Shell>
}
