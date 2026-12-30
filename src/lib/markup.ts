// The small writing format used by every publication. See content/guidebooks/README.md.
export type Size = 'small' | 'normal' | 'large'
export type Block =
  | { t: 'h' | 'p' | 'safety' | 'quote'; text: string }
  | { t: 'ul' | 'ol' | 'check'; items: string[] }
  | { t: 'lines'; n: number } | { t: 'box'; label: string; h: number } | { t: 'art'; motif: string; size?: Size }
  | { t: 'photo'; src: string; size: Size; alt: string } | { t: 'side'; a: Block[]; b: Block[] }
  | { t: 'grid'; cells: { motif: string; label: string }[] } | { t: 'table'; head: string[]; rows: number }
  | { t: 'make'; kind: string; n: number; text: string }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n || lo))
export function parse(src: string): Block[] {
  const out: Block[] = []
  let para: string[] = []
  const flush = () => { if (para.length) out.push({ t: 'p', text: para.join('\n') }); para = [] }
  const item = (t: 'ul' | 'ol' | 'check', s: string) => { flush(); const last = out.at(-1); if (last?.t === t) last.items.push(s); else out.push({ t, items: [s] }) }
  let gap = false
  const all = src.replace(/\r/g, '').split('\n')
  for (let at = 0; at < all.length; at++) {
    const l = all[at].trim()
    let m: RegExpMatchArray | null
    if (!l) { flush(); gap = true; continue }
    if ((m = l.match(/^#{2,4} (.+)/))) { flush(); out.push({ t: 'h', text: m[1] }) }
    else if ((m = l.match(/^\[ ?\] (.+)/))) item('check', m[1])
    else if ((m = l.match(/^[-•] (.+)/))) item('ul', m[1])
    else if ((m = l.match(/^(\d+)\. (.+)/)) && !/ 2\. /.test(l)) { if (m[1] === '1') { flush(); out.push({ t: 'ol', items: [m[2]] }) } else item('ol', m[2]) }
    else if ((m = l.match(/^! (.+)/))) { flush(); out.push({ t: 'safety', text: m[1] }) }
    else if ((m = l.match(/^> (.+)/))) { flush(); out.push({ t: 'quote', text: m[1] }) }
    else if ((m = l.match(/^~lines (\d+)$/))) { flush(); out.push({ t: 'lines', n: clamp(+m[1], 1, 26) }) }
    else if ((m = l.match(/^~box (.+) (\d+)$/))) { flush(); out.push({ t: 'box', label: m[1], h: clamp(+m[2], 50, 460) }) }
    else if ((m = l.match(/^~art (\w+)(?: (small|large))?$/))) { flush(); out.push({ t: 'art', motif: m[1], ...(m[2] && { size: m[2] as Size }) }) }
    else if ((m = l.match(/^~photo ([0-9a-f-]{36}\.jpg) (small|normal|large) (.*)$/))) { flush(); out.push({ t: 'photo', src: m[1], size: m[2] as Size, alt: m[3] }) }
    else if (l === '~side') { // two columns: ~side, then ~next, then ~end
      flush(); const lines: string[][] = [[], []]; let side = 0
      for (at++; at < all.length && all[at].trim() !== '~end'; at++) {
        if (all[at].trim() === '~next') side = 1; else if (all[at].trim() !== '~side') lines[side].push(all[at])
        if (/^~make /.test(all[at].trim())) while (++at < all.length) { lines[side].push(all[at]); if (all[at].trim() === '~end') break }
      }
      out.push({ t: 'side', a: parse(lines[0].join('\n')), b: parse(lines[1].join('\n')) })
    }
    else if ((m = l.match(/^~make (\w+)(?: (\d+))?$/))) { // a drawing, puzzle or chart: ~make, its lines, then ~end
      flush(); const lines: string[] = []
      for (at++; at < all.length && all[at].trim() !== '~end'; at++) if (all[at].trim()) lines.push(all[at].trim())
      out.push({ t: 'make', kind: m[1], n: clamp(+(m[2] ?? 0), 0, 30), text: lines.join('\n') })
    }
    else if ((m = l.match(/^~grid (.+)$/))) { flush(); out.push({ t: 'grid', cells: m[1].split(',').map(c => { const [a, ...b] = c.split(':'); return { motif: a.trim(), label: b.join(':').trim() } }) }) }
    else if ((m = l.match(/^~table (.+) x(\d+)$/))) { flush(); out.push({ t: 'table', head: m[1].split('|').map(s => s.trim()), rows: clamp(+m[2], 1, 30) }) }
    else para.push(l)
    void gap; gap = false
  }
  flush()
  return out
}
/** The rows of a chart. */
export const chartOf = (text: string) => { const [head = [], ...rows] = text.split('\n').map(l => l.split('|').map(x => x.trim())); return { head, rows: rows.map(r => head.map((_, i) => r[i] ?? '')) } }
/** The part of the booklet a page starts with, if it names one. */
export const partOf = (body: string) => body.match(/^~make part[^\n]*\n([^\n]+)/)?.[1].trim() ?? ''
/** Splits **bold** runs. */
export const runs = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((text, i) => ({ text, bold: i % 2 === 1 })).filter(r => r.text)
export const bookKinds = {
  guidebook: 'Guidebooks', badge_workbook: 'Badge booklets', activity_booklet: 'Activity booklets', journal: 'Nature journals', seasonal: 'Seasonal activities',
  skills: 'Skills handbooks', service_guide: 'Service projects', parent_guide: 'For families', leader_manual: 'Leader manuals', ceremony: 'Ceremonies and advancement',
} as Record<string, string>
export const bookArt: Record<string, string> = { guidebook: 'book', badge_workbook: 'star', activity_booklet: 'footprints', journal: 'feather', seasonal: 'leaf', skills: 'hammer', service_guide: 'hands', parent_guide: 'people', leader_manual: 'lantern', ceremony: 'candle' }
