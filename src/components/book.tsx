import { Fragment } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Made } from './made'
import { motifs } from './motifs'
import { parse, runs, type Block } from '@/lib/markup'

export function Motif({ name, size = 48 }: { name: string; size?: number }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className="shrink-0" dangerouslySetInnerHTML={{ __html: motifs[name] ?? motifs.leaf }} />
}
export function Rich({ children }: { children: string }) {
  return <>{children.split('\n').map((l, i) => <Fragment key={i}>{i > 0 && <br />}{runs(l).map((r, j) => r.bold ? <strong key={j}>{r.text}</strong> : <Fragment key={j}>{r.text}</Fragment>)}</Fragment>)}</>
}
/** On-screen reading version of a publication chapter. Writing spaces are shown, and meant for the printed copy. */
export function BookText({ body, big }: { body: string; big?: boolean }) {
  return <div className={`grid gap-4 max-w-[70ch] ${big ? 'text-xl' : 'text-lg'}`}><Pieces blocks={parse(body)} /></div>
}
export const drawn = { small: 100, normal: 180, large: 280 }, tall = { small: 'max-h-48', normal: 'max-h-80', large: 'max-h-[34rem]' }
export const bookImage = (src: string) => `/api/book-image/${src}`
function Pieces({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((b, i) => {
        switch (b.t) {
          case 'h': return <h3 key={i} className="mt-3 text-xl!">{b.text}</h3>
          case 'p': return <p key={i}><Rich>{b.text}</Rich></p>
          case 'quote': return <blockquote key={i} className="font-serif border-l-4 border-light pl-4"><Rich>{b.text}</Rich></blockquote>
          case 'safety': return <p key={i} className="rounded-xl bg-[#f3e4dc] p-4 flex gap-3 text-base"><ShieldAlert className="shrink-0 text-clay" aria-label="Safety" /><span><Rich>{b.text}</Rich></span></p>
          case 'ul': return <ul key={i} className="ticks">{b.items.map(t => <li key={t}><Rich>{t}</Rich></li>)}</ul>
          case 'ol': return <ol key={i} className="list-decimal pl-7 grid gap-2 marker:font-bold marker:text-forest">{b.items.map((t, j) => <li key={j}><Rich>{t}</Rich></li>)}</ol>
          case 'check': return <ul key={i} className="grid gap-2">{b.items.map(t => <li key={t} className="flex gap-3"><span aria-hidden className="mt-1.5 size-4 shrink-0 border-2 border-forest rounded" /><Rich>{t}</Rich></li>)}</ul>
          case 'lines': return <div key={i} aria-hidden>{Array.from({ length: Math.min(b.n, 6) }, (_, j) => <div key={j} className="h-9 border-b border-sage" />)}</div>
          case 'box': return <div key={i} className="rounded-xl border-2 border-dashed border-light bg-white p-3 muted text-base" style={{ minHeight: b.h }}>{b.label}</div>
          case 'art': return <div key={i} className="justify-self-center"><Motif name={b.motif} size={drawn[b.size ?? 'normal']} /></div>
          // eslint-disable-next-line @next/next/no-img-element -- already resized when it was uploaded
          case 'photo': return <img key={i} src={bookImage(b.src)} alt={b.alt} loading="lazy" className={`rounded-xl justify-self-center w-auto max-w-full ${tall[b.size]}`} />
          case 'make': return <Made key={i} kind={b.kind} n={b.n} text={b.text} />
          case 'side': return <div key={i} className="grid gap-6 sm:grid-cols-2"><div className="grid gap-4 content-start min-w-0"><Pieces blocks={b.a} /></div><div className="grid gap-4 content-start min-w-0"><Pieces blocks={b.b} /></div></div>
          case 'grid': return <ul key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-2">{b.cells.map((c, j) => <li key={j} className="bg-white border border-sage/50 rounded-xl p-3 grid justify-items-center text-center text-base gap-1"><Motif name={c.motif} size={64} />{c.label}</li>)}</ul>
          case 'table': return <div key={i} className="scroll"><table className="table bg-white"><thead><tr>{b.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{Array.from({ length: Math.min(b.rows, 4) }, (_, r) => <tr key={r}>{b.head.map(h => <td key={h}>&nbsp;</td>)}</tr>)}</tbody></table></div>
        }
      })}</>
}
