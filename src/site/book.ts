// Turns a book's stored writing into pieces the editor can move, and back again.
import sanitizeHtml from 'sanitize-html'
import { motifs } from '@/components/motifs'
import { parse, runs, type Block, type Size } from '@/lib/markup'
import { bookBlocks } from './book-spec'
import { cleanItems } from './clean'
import type { Item, PageData } from './spec'

export type Chapter = { id: string | null; title: string; body: string; leaders?: boolean }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const html = (s: string) => runs(s).map(r => r.bold ? `<strong>${esc(r.text)}</strong>` : esc(r.text)).join('').replace(/ {2}/g, ' \u00a0').replace(/\n/g, '<br>')
const lis = (tag: string, items: string[]) => `<${tag}>${items.map(i => `<li><p>${html(i)}</p></li>`).join('')}</${tag}>`

export function toEditor(chapters: Chapter[]): PageData {
  let n = 0
  const make = (type: string, props: Record<string, unknown>): Item => ({ type, props: { ...props, id: `${type}-${++n}` } })
  const pieces = (blocks: Block[]) => {
    const out: Item[] = []
    // Neighbouring paragraphs and lists become one piece, which is easier to write in.
    const join = (type: string, more: string) => { const last = out.at(-1); if (last?.type === type) last.props.text += more; else out.push(make(type, { text: more })) }
    for (const b of blocks) switch (b.t) {
      case 'h': out.push(make('Heading', { text: b.text })); break
      case 'p': join('Words', `<p>${html(b.text)}</p>`); break
      case 'ul': case 'ol': join('Words', lis(b.t, b.items)); break
      case 'check': join('Ticks', lis('ul', b.items)); break
      case 'safety': join('Safety', `<p>${html(b.text)}</p>`); break
      case 'quote': join('Quote', `<p>${html(b.text)}</p>`); break
      case 'lines': out.push(make('Lines', { n: String(b.n) })); break
      case 'box': out.push(make('Draw', { label: b.label, h: String(Math.round(b.h / 10) * 10) })); break
      case 'art': out.push(make('Art', { motif: b.motif in motifs ? b.motif : 'leaf', size: b.size ?? 'normal' })); break
      case 'photo': out.push(make('Photo', { image: b.src, alt: b.alt, size: b.size })); break
      case 'grid': out.push(make('Hunt', { items: b.cells.map(c => ({ motif: c.motif in motifs ? c.motif : 'leaf', label: c.label })) })); break
      case 'table': out.push(make('Table', { items: b.head.map(text => ({ text })), rows: String(b.rows) })); break
      case 'make': out.push(make('Made', { kind: b.kind, n: String(b.n), text: b.text })); break
      case 'side': out.push(make('Side', { a: pieces(b.a), b: pieces(b.b) })); break
    }
    return out
  }
  return { root: { props: { title: '', description: '' } }, content: chapters.map(c => make('Chapter', { section: c.id ?? '', title: c.title, leaders: c.leaders ? 'yes' : 'no', content: pieces(parse(c.body)) })) }
}

/** Reads formatted words as paragraphs and list items. Bold is the only styling the printed books use. */
function read(src: unknown) {
  const safe = sanitizeHtml(String(src ?? ''), { allowedTags: ['p', 'br', 'strong', 'b', 'ul', 'ol', 'li'], allowedAttributes: {} })
  const out: { t: 'p' | 'ul' | 'ol'; items: string[] }[] = [], lists: ('ul' | 'ol')[] = []
  let now = '', item = false, fresh = true
  const flush = () => {
    const text = now.replace(/\*\*(\s*)\*\*/g, '$1').split('\n').map(l => l.replace(/[\t\u00a0]/g, ' ').trim()).filter(Boolean); now = ''
    if (!text.length) return
    const t = lists.at(-1) ?? 'p', last = out.at(-1), line = text.join(t === 'p' ? '\n' : ' ')
    if (t === 'p') out.push({ t, items: [line] })
    else if (item && last && last.t === t) last.items[last.items.length - 1] += ` ${line}`
    else if (last?.t === t && !fresh) last.items.push(line)
    else out.push({ t, items: [line] })
    fresh = false; item = lists.length > 0
  }
  for (const [, close, tag, text] of safe.matchAll(/<(\/?)(\w+)[^>]*>|([^<]+)/g)) {
    if (text) now += text.replace(/\n/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    else if (tag === 'br') now += '\n'
    else if (tag === 'strong' || tag === 'b') now += '**'
    else if (tag === 'li') { flush(); item = false }
    else if (tag === 'p') flush()
    else { flush(); item = false; if (close) lists.pop(); else { if (!lists.length) fresh = true; lists.push(tag as 'ul') } }
  }
  flush()
  return out
}
const flat = (src: unknown) => read(src).flatMap(x => x.items.flatMap(i => i.split('\n')))
const one = (v: unknown, not = /[]/g) => String(v ?? '').replace(not, ' ').replace(/\s+/g, ' ').trim()

function write(items: Item[]): string {
  return items.map(({ type, props: p }) => {
    switch (type) {
      case 'Heading': return one(p.text) && `### ${one(p.text)}`
      case 'Words': return read(p.text).map(x => x.t === 'p' ? x.items[0] : x.items.map((i, n) => x.t === 'ul' ? `- ${i}` : `${n + 1}. ${i}`).join('\n')).join('\n\n')
      case 'Ticks': return flat(p.text).map(i => `[ ] ${i}`).join('\n')
      case 'Safety': return flat(p.text).map(i => `! ${i}`).join('\n')
      case 'Quote': return flat(p.text).map(i => `> ${i}`).join('\n')
      case 'Lines': return `~lines ${p.n}`
      case 'Draw': return `~box ${one(p.label) || 'Draw here'} ${p.h}`
      case 'Art': return `~art ${p.motif}${p.size === 'normal' ? '' : ` ${p.size as Size}`}`
      case 'Photo': return p.image ? `~photo ${p.image} ${p.size} ${one(p.alt)}` : ''
      case 'Hunt': { const c = (p.items as { motif: string; label: string }[]).map(x => `${x.motif}:${one(x.label, /,/g)}`); return c.length ? `~grid ${c.join(', ')}` : '' }
      case 'Table': { const c = (p.items as { text: string }[]).map(x => one(x.text, /\|/g)).filter(Boolean); return c.length ? `~table ${c.join('|')} x${p.rows}` : '' }
      case 'Made': { const l = String(p.text ?? '').split('\n').map(x => one(x)).filter(x => x && x !== '~end'); return l.length || p.kind === 'done' ? `~make ${p.kind} ${p.n}\n${l.join('\n')}\n~end`.replace('\n\n', '\n') : '' }
      case 'Side': { const [a, b] = [write(p.a as Item[]), write(p.b as Item[])]; return a || b ? `~side\n${a}\n~next\n${b}\n~end` : '' }
      default: return ''
    }
  }).filter(Boolean).join('\n\n')
}
/** Everything sent by the editor passes through here. Pieces dropped outside a chapter join the one before them. */
export function fromEditor(raw: unknown, before: Chapter[] = []): Chapter[] {
  const top = cleanItems((raw as { content?: unknown })?.content, bookBlocks, 4000), chapters: { id: string | null; title: string; leaders: boolean; items: Item[] }[] = [], used = new Set<string>()
  // A chapter cannot sit inside a chapter, nor side by side inside itself.
  const only = (l: Item[], side = false): Item[] => l.flatMap(i => i.type === 'Chapter' ? only(i.props.content as Item[], side) : i.type !== 'Side' ? [i] : side ? [...only(i.props.a as Item[], true), ...only(i.props.b as Item[], true)] : [{ ...i, props: { ...i.props, a: only(i.props.a as Item[], true), b: only(i.props.b as Item[], true) } }])
  for (const i of top) {
    if (i.type !== 'Chapter') { if (!chapters.length) chapters.push({ id: null, title: 'A new chapter', leaders: false, items: [] }); chapters.at(-1)!.items.push(...only([i])); continue }
    const id = i.props.section as string, known = before.some(b => b.id === id) && !used.has(id); if (known) used.add(id)
    chapters.push({ id: known ? id : null, title: one(i.props.title), leaders: i.props.leaders === 'yes', items: only(i.props.content as Item[]) })
  }
  return chapters.map(({ items, ...c }) => {
    const body = write(items), old = before.find(b => b.id === c.id)?.body
    // Leave the stored writing exactly as it was when nothing in it changed.
    return { ...c, body: old != null && JSON.stringify(toEditor([{ ...c, body: old }])) === JSON.stringify(toEditor([{ ...c, body }])) ? old : body }
  })
}
export function bookProblems(c: Chapter[]) {
  const out: string[] = []
  if (!c.length) out.push('A book needs at least one chapter.')
  c.forEach((x, i) => {
    const name = x.title ? `“${x.title}”` : `Chapter ${i + 1}`
    if (!x.title) out.push(`${name} needs a title.`)
    if (x.body.length < 3) out.push(`${name} is empty.`)
    if (x.body.length > 60000) out.push(`${name} is too long. Split it into two chapters.`)
    if (/^~photo \S+ \w+ *$/m.test(x.body)) out.push(`A picture in ${name} has no description. Say what it shows, for people who cannot see it.`)
  })
  return out
}
