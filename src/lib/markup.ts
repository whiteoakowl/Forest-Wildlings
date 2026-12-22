// The small writing format used by every publication. See content/guidebooks/README.md.
export type Block =
  | { t: 'h' | 'p' | 'safety' | 'quote'; text: string }
  | { t: 'ul' | 'ol' | 'check'; items: string[] }
  | { t: 'lines'; n: number } | { t: 'box'; label: string; h: number } | { t: 'art'; motif: string }
  | { t: 'grid'; cells: { motif: string; label: string }[] } | { t: 'table'; head: string[]; rows: number }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n || lo))
export function parse(src: string): Block[] {
  const out: Block[] = []
  let para: string[] = []
  const flush = () => { if (para.length) out.push({ t: 'p', text: para.join('\n') }); para = [] }
  const item = (t: 'ul' | 'ol' | 'check', s: string) => { flush(); const last = out.at(-1); if (last?.t === t) last.items.push(s); else out.push({ t, items: [s] }) }
  let gap = false
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    const l = raw.trim()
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
    else if ((m = l.match(/^~art (\w+)$/))) { flush(); out.push({ t: 'art', motif: m[1] }) }
    else if ((m = l.match(/^~grid (.+)$/))) { flush(); out.push({ t: 'grid', cells: m[1].split(',').map(c => { const [a, ...b] = c.split(':'); return { motif: a.trim(), label: b.join(':').trim() } }) }) }
    else if ((m = l.match(/^~table (.+) x(\d+)$/))) { flush(); out.push({ t: 'table', head: m[1].split('|').map(s => s.trim()), rows: clamp(+m[2], 1, 30) }) }
    else para.push(l)
    void gap; gap = false
  }
  flush()
  return out
}
/** Splits **bold** runs. */
export const runs = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((text, i) => ({ text, bold: i % 2 === 1 })).filter(r => r.text)
export const bookKinds = {
  guidebook: 'Guidebooks', badge_workbook: 'Badge workbooks', activity_booklet: 'Activity booklets', journal: 'Nature journals', seasonal: 'Seasonal activities',
  skills: 'Skills handbooks', service_guide: 'Service projects', parent_guide: 'For families', leader_manual: 'Leader manuals', ceremony: 'Ceremonies and advancement',
} as Record<string, string>
export const bookArt: Record<string, string> = { guidebook: 'book', badge_workbook: 'star', activity_booklet: 'footprints', journal: 'feather', seasonal: 'leaf', skills: 'hammer', service_guide: 'hands', parent_guide: 'people', leader_manual: 'lantern', ceremony: 'candle' }
