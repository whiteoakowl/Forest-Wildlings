'use client'
import { useMemo, type ComponentType, type ReactNode } from 'react'
import type { Config } from '@puckeditor/core'
import { ShieldAlert } from 'lucide-react'
import { saveBook } from '@/app/actions/books'
import type { Size } from '@/lib/markup'
import { kinds, pictures, sceneNames } from '@/art/make'
import { bookBlocks } from '@/site/book-spec'
import { bookImage, drawn, Motif, tall } from './book'
import { Made } from './made'
import type { BookEditorProps } from './book-editor'
import { Canvas, fieldsOf, groupsOf } from './editor-kit'

type P = { text: ReactNode; kind: string; title: ReactNode; leaders: string; label: string; n: string; h: string; rows: string; motif: string; image: string; alt: string; size: Size; items: { text: string; motif: string; label: string }[] }
const Slot = ({ of, name, className }: { of: Record<string, unknown>; name: string; className: string }) => { const S = of[name] as ComponentType<{ className: string; minEmptyHeight: number }>; return <S className={`slot ${className}`} minEmptyHeight={70} /> }
/** The same look as the reading pages, with everything clickable. */
function draw(type: string, p: P, all: Record<string, unknown>, color: string) {
  switch (type) {
    case 'Chapter': return <section className="grid gap-5 bg-white rounded-2xl p-6 md:p-10 shadow-soft">{p.leaders === 'yes' && <p className="tag tag-clay w-fit">For leaders</p>}<h2 className="rounded-xl p-4 text-2xl!" style={{ background: `color-mix(in srgb, ${color} 18%, white)` }}>{p.title}</h2><Slot of={all} name="content" className="grid gap-4 text-lg" /></section>
    case 'Side': return <div className="grid gap-6 sm:grid-cols-2"><Slot of={all} name="a" className="grid gap-4 content-start" /><Slot of={all} name="b" className="grid gap-4 content-start" /></div>
    case 'Heading': return <h3 className="mt-3 text-xl!">{p.text}</h3>
    case 'Words': return <div className="rich">{p.text}</div>
    case 'Ticks': return <div className="rich tick-boxes">{p.text}</div>
    case 'Safety': return <div className="rounded-xl bg-[#f3e4dc] p-4 flex gap-3 text-base"><ShieldAlert className="shrink-0 text-clay" aria-label="Safety" /><div className="rich min-w-0">{p.text}</div></div>
    case 'Quote': return <div className="rich font-serif border-l-4 border-light pl-4">{p.text}</div>
    case 'Made': return <div className="grid gap-2"><Made kind={p.kind} n={Number(p.n)} text={String(p.text ?? '')} /><details className="text-sm muted"><summary>{kinds[p.kind]?.hint}</summary>{p.kind === 'scene' ? sceneNames.map(([k, t]) => `${k} (${t})`).join(', ') : ['part', 'chart', 'search', 'cross', 'trace', 'leaves', 'done'].includes(p.kind) ? '' : `Names you can use: ${pictures.join(', ')}`}</details></div>
    case 'Lines': return <div aria-hidden>{Array.from({ length: Number(p.n) }, (_, j) => <div key={j} className="h-9 border-b border-sage" />)}</div>
    case 'Draw': return <div className="rounded-xl border-2 border-dashed border-light bg-white p-3 muted text-base" style={{ minHeight: Number(p.h) }}>{p.label}</div>
    case 'Art': return <div className="grid justify-items-center"><Motif name={p.motif} size={drawn[p.size]} /></div>
    // eslint-disable-next-line @next/next/no-img-element -- already resized when it was uploaded
    case 'Photo': return p.image ? <div className="grid justify-items-center"><img src={bookImage(p.image)} alt={p.alt} className={`rounded-xl w-auto max-w-full ${tall[p.size]}`} /></div> : <p className="rounded-xl border-2 border-dashed border-sage p-6 text-center muted">Choose a picture in the settings</p>
    case 'Hunt': return <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">{p.items.map((c, j) => <li key={j} className="bg-white border border-sage/50 rounded-xl p-3 grid justify-items-center text-center text-base gap-1"><Motif name={c.motif} size={64} />{c.label}</li>)}</ul>
    case 'Table': return <div className="scroll"><table className="table bg-white"><thead><tr>{p.items.map((c, j) => <th key={j} scope="col">{c.text}</th>)}</tr></thead><tbody>{Array.from({ length: Number(p.rows) }, (_, r) => <tr key={r}>{p.items.map((c, j) => <td key={j}>&nbsp;</td>)}</tr>)}</tbody></table></div>
  }
}
const config = (color: string, canDelete: boolean): Config => ({
  categories: { ...groupsOf(bookBlocks, 4), other: { visible: false } },
  root: { fields: {}, render: ({ children }: { children?: ReactNode }) => <div className="min-h-screen bg-ivory p-4 md:p-8"><div className="book-root max-w-3xl mx-auto">{children}</div></div> },
  components: Object.fromEntries(Object.entries(bookBlocks).map(([type, b]) => {
    const f = fieldsOf(b)
    // Chapters sit next to each other, never inside one another.
    for (const k of Object.keys(f)) if (f[k].type === 'slot') f[k] = { type: 'slot', disallow: type === 'Side' ? ['Chapter', 'Side'] : ['Chapter'] }
    return [type, { label: b.l, fields: f, defaultProps: structuredClone(b.d), ...(type === 'Chapter' && !canDelete && { resolvePermissions: (d: { props: { section?: string } }) => ({ delete: !d.props.section }) }), render: (p: Record<string, unknown>) => <>{draw(type, p as P, p, color)}</> }]
  })),
}) as Config
export default function BookCanvas({ id, name, version, data, color, canDelete, live }: BookEditorProps) {
  const made = useMemo(() => config(color, canDelete), [color, canDelete])
  return <Canvas config={made} id={id} name={name} version={version} data={data} what="Book editor" bucket="book-images" home={`/admin/guidebooks/${id}`} preview={`/admin/guidebooks/${id}/preview`} publishAs="Update the book" done="Book updated" ask={live ? 'Put these changes in the book now? Everyone who can read it will see them.' : 'Put these changes in the book now? The book itself stays unpublished until you change its status.'} send={saveBook} />
}
