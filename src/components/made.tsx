import { make } from '@/art/make'
import { chartOf } from '@/lib/markup'
/** A drawing, puzzle, chart or certificate, as it looks on a screen. */
export function Made({ kind, n, text }: { kind: string; n: number; text: string }) {
  if (kind === 'part') return <p className="tag w-fit">{text}</p>
  if (kind === 'chart') { const { head, rows } = chartOf(text); return <div className="scroll"><table className="table bg-white"><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j}>{x === '[]' ? <span className="block size-4 border-2 border-forest rounded" /> : x || '\u00a0'}</td>)}</tr>)}</tbody></table></div> }
  const m = make(kind, n, text)
  if (!m) return null
  const full = kind === 'scene' || kind === 'award'
  // The drawing is made by our own code, and every word in it has been made safe.
  return <svg viewBox={`0 0 ${m.w} ${m.h}`} role="img" aria-label={m.alt} className={`w-full h-auto justify-self-center font-sans ${full ? 'max-w-xl' : 'max-w-2xl'}`} dangerouslySetInnerHTML={{ __html: m.svg }} />
}
