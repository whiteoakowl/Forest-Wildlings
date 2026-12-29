// Everything saved by the page editor passes through here when it is saved and again whenever a page is shown.
// Only known blocks, known settings and safe words, links and pictures get through, so nobody can place a script on the site.
import sanitizeHtml from 'sanitize-html'
import { blocks, goodImage, goodLink, working, type Block, type Field, type Item, type PageData } from './spec'

const turn = { 'text-align': [/^(left|center|right)$/] }
export const cleanRich = (v: unknown, max = 20000) => sanitizeHtml(typeof v === 'string' ? v.slice(0, max) : '', {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'hr'],
  allowedAttributes: { a: ['href', 'rel'], p: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], ol: ['start'] },
  allowedStyles: { p: turn, h2: turn, h3: turn, h4: turn },
  allowedSchemes: ['https', 'mailto', 'tel'], allowProtocolRelative: false,
  transformTags: { h1: 'h2', h5: 'h4', h6: 'h4', a: (_t, a) => ({ tagName: 'a', attribs: (goodLink(a.href ?? '') ? { href: a.href, ...(/^https:/i.test(a.href) && { rel: 'noopener' }) } : {}) as Record<string, string> }) },
})
const words = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, max) : ''
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)
type State = { ids: Set<string>; count: number; main: boolean; path: string; map: Record<string, Block>; max: number }

function value(f: Field, v: unknown, d: unknown, s: State, depth: number): unknown {
  switch (f.k) {
    case 'text': return words(v ?? d, f.max).replace(/\s*\n\s*/g, ' ')
    case 'area': return words(v ?? d, f.max)
    case 'rich': return cleanRich(v ?? d, f.max)
    case 'keep': return typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v) ? v : ''
    case 'pick': return f.o.some(([x]) => x === v) ? v : d ?? f.o[0][0]
    case 'link': { const x = words(v ?? d, 500).trim(); return goodLink(x) ? x : '' }
    case 'image': return typeof v === 'string' && goodImage(v) ? v : ''
    case 'slot': return list(v, s, depth + 1)
    case 'list': return (Array.isArray(v) ? v : []).slice(0, f.max).map(i => Object.fromEntries(Object.entries(f.f).map(([k, g]) => [k, value(g, i && typeof i === 'object' ? i[k] : undefined, f.d[k], s, depth)])))
  }
}
function list(v: unknown, s: State, depth: number): Item[] {
  if (!Array.isArray(v) || depth > 8) return []
  return v.flatMap((i): Item[] => {
    const type = i?.type
    if (typeof type !== 'string' || !own(s.map, type) || ++s.count > s.max) return []
    if (type === 'Main') { if (s.main || !working[s.path]) return []; s.main = true }
    const b = s.map[type], p = i.props && typeof i.props === 'object' ? i.props : {}
    let id = typeof p.id === 'string' && /^[\w-]{1,80}$/.test(p.id) ? p.id : `${type}-${s.count}`
    while (s.ids.has(id)) id = `${id.slice(0, 60)}-${s.ids.size}`
    s.ids.add(id)
    return [{ type, props: { ...Object.fromEntries(Object.entries(b.f).map(([k, f]) => [k, value(f, p[k], b.d[k], s, depth)])), id } }]
  })
}
export const cleanItems = (raw: unknown, map: Record<string, Block>, max: number) => list(raw, { ids: new Set(), count: 0, main: false, path: '', map, max }, 0)
export function cleanPage(raw: unknown, path: string): PageData {
  const d = (raw && typeof raw === 'object' ? raw : {}) as { root?: { props?: Record<string, unknown> }; content?: unknown }, r = d.root?.props ?? {}
  const s: State = { ids: new Set(), count: 0, main: false, path, map: blocks, max: 600 }, content = list(d.content, s, 0)
  if (working[path] && !s.main) content.push({ type: 'Main', props: { id: 'Main-page' } })
  return { root: { props: { title: words(r.title, 80).trim(), description: words(r.description, 200).trim(), menu: ['top', 'bottom'].includes(String(r.menu)) ? String(r.menu) : 'none' } }, content }
}
export function every(items: Item[], fn: (i: Item) => void) {
  for (const i of items) { fn(i); for (const [k, f] of Object.entries(blocks[i.type]?.f ?? {})) if (f.k === 'slot') every((i.props[k] ?? []) as Item[], fn) }
}
/** What must be put right before a page can go live, in words for the person editing. */
export function problems(d: PageData) {
  const out: string[] = [], seen = new Set<string>(), say = (t: string) => { if (!seen.has(t)) { seen.add(t); out.push(t) } }
  if (!d.root.props.title) say('Give the page a name for browsers and search engines. Click an empty part of the page to find it.')
  let tops = 0
  every(d.content, i => {
    const p = i.props as Record<string, string & Record<string, string>[]>
    if (i.type === 'Hero') { tops++; if (!p.title.trim()) say('The page top needs a title.') }
    if (i.type === 'Image' && p.image && !p.alt.trim()) say('A picture has no description. Say what it shows, for people who cannot see it.')
    if ((i.type === 'Gallery' || i.type === 'Cards') && p.items.some(x => x.image && !x.alt.trim())) say(`A picture in “${blocks[i.type].l}” has no description. Say what it shows, for people who cannot see it.`)
    if (i.type === 'Buttons') p.items.forEach(x => { if (!x.label.trim()) say('A button has no words on it.'); else if (!x.href) say(`The button “${x.label}” does not go anywhere yet.`) })
  })
  if (tops > 1) say('A page can have only one “Page top”. Use a Section and a Heading for the others.')
  if (!d.content.length) say('The page is empty.')
  return out
}
