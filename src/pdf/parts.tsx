import path from 'node:path'
import { Font, Image, StyleSheet, Text, View, Svg, G, Path, Circle, Ellipse, Rect } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { drawingOf, frameOf, motifs, paintedShield, toned } from '@/components/motifs'
import { drawn } from '@/components/book'
import { parse, runs, type Block } from '@/lib/markup'

const font = (f: string) => path.join(process.cwd(), 'src/pdf/fonts', f)
Font.register({ family: 'Bitter', fonts: [{ src: font('bitter-latin-400-normal.woff') }, { src: font('bitter-latin-700-normal.woff'), fontWeight: 700 }] })
Font.register({ family: 'Nunito', fonts: [{ src: font('nunito-sans-latin-400-normal.woff') }, { src: font('nunito-sans-latin-700-normal.woff'), fontWeight: 700 }, { src: font('nunito-sans-latin-400-italic.woff'), fontStyle: 'italic' }] })
Font.registerHyphenationCallback(w => [w])

export const c = { deep: '#334239', forest: '#516f55', leaf: '#729872', light: '#a4c2a3', soft: '#c7d7c6', pale: '#e9efe8', ivory: '#f2f3f0', sand: '#ddcfbf', clay: '#8f5842', moss: '#56645c', sage: '#a1a7a0' }
export const tint = (hex: string, a: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a) + 255 * a).toString(16).padStart(2, '0')).join('')
export const shade = (hex: string, a: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('')

// The motifs are simple SVG strings. This turns them into PDF shapes.
const cache = new Map<string, ReactNode>()
function shapes(src: string): ReactNode {
  const hit = cache.get(src)
  if (hit) return hit
  type El = { tag: string; at: Record<string, string>; kids: El[] }
  const root: El = { tag: 'g', at: {}, kids: [] }, stack = [root]
  for (const [, close, tag, attrs, self] of src.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (close) { stack.pop(); continue }
    const at = Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1].replace(/-(\w)/g, (_, x) => x.toUpperCase()), m[2]]))
    const el = { tag, at, kids: [] }
    stack.at(-1)!.kids.push(el)
    if (!self) stack.push(el)
  }
  const draw = (e: El, i: number): ReactNode => {
    const p = e.at as never
    switch (e.tag) {
      case 'g': return <G key={i} {...p as object}>{e.kids.map(draw)}</G>
      case 'path': return <Path key={i} {...p as { d: string }} />
      case 'circle': return <Circle key={i} {...p as { r: string; cx: string; cy: string }} />
      case 'ellipse': return <Ellipse key={i} {...p as { rx: string; ry: string; cx: string; cy: string }} />
      case 'rect': return <Rect key={i} {...p as { width: string; height: string; x: string; y: string }} />
    }
  }
  const node = root.kids.map(draw)
  cache.set(src, node)
  return node
}
export const Motif = ({ name, size }: { name: string; size: number }) => <Svg viewBox="0 0 48 48" width={size} height={size}>{shapes(motifs[name] ?? motifs.leaf)}</Svg>
const star = 'M0-5L1.5-1.5L5-1.2L2.3 1.2L3.1 5L0 3L-3.1 5L-2.3 1.2L-5-1.2L-1.5-1.5Z'
export type Art = { data: Buffer; format: 'jpg' } | null
/** An uploaded picture, set in a circle over the middle of a patch or emblem. */
// eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text
const Over = ({ art, size, at, wide, children }: { art: Art; size: number; at: [number, number]; wide: number; children: ReactNode }) => <View style={{ width: size, height: size }}>{children}<Image src={art!} style={{ position: 'absolute', left: size * at[0], top: size * at[1], width: size * wide, height: size * wide, borderRadius: size * wide / 2, objectFit: 'cover' }} /></View>
export function Patch({ art, ...p }: { motif: string; color: string; size: number; stage?: string; art?: Art }) { return art ? <Over art={art} size={p.size} at={[.13, .13]} wide={.74}><Plain {...p} bare /></Over> : <Plain {...p} /> }
function Plain({ motif, color, size, stage, bare }: { motif: string; color: string; size: number; stage?: string; bare?: boolean }) {
  const n = { discover: 1, develop: 2, master: 3 }[stage ?? ''] ?? 0, { rim, center } = frameOf(motif, color)
  return (
    <Svg viewBox="0 0 100 100" width={size} height={size}>
      <Circle cx={50} cy={50} r={48.4} fill={toned(rim, -.5)} /><Circle cx={50} cy={50} r={47} fill={rim} />
      <Circle cx={50} cy={50} r={44.4} fill="none" stroke={toned(rim, .34)} strokeWidth={1.6} /><Circle cx={50} cy={50} r={40.6} fill={toned(rim, -.42)} />
      <Circle cx={50} cy={50} r={39.6} fill={center} /><Circle cx={50} cy={48} r={31} fill={toned(center, .28)} />
      <Circle cx={50} cy={50} r={37} fill="none" stroke={toned(center, -.32)} strokeWidth={.9} strokeDasharray="2.6 1.9" />
      {!bare && <G transform="translate(23 22.5) scale(1.125)">{shapes(drawingOf(motif))}</G>}
      {Array.from({ length: n }, (_, i) => <G key={i} transform={`translate(${50 + (i - (n - 1) / 2) * 10} 88)`}><Path d={star} fill="#f6d77a" stroke="#7a5236" strokeWidth={.7} /></G>)}
    </Svg>)
}
/** The Forest Master Award badge, for its certificate. */
// eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text
export const MasterPatch = ({ size }: { size: number }) => <Image src={path.join(process.cwd(), 'src/pdf/emblems/forest-master.png')} style={{ width: size, height: size }} />
export function Emblem({ art, ...p }: { motif: string; color: string; size: number; art?: Art }) {
  const shield = art ? null : paintedShield(p.motif)
  // eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text
  if (shield) return <Image src={path.join(process.cwd(), 'src/pdf/emblems', `${shield}.png`)} style={{ width: p.size, height: p.size }} />
  return art ? <Over art={art} size={p.size} at={[.16, .11]} wide={.68}><Shield {...p} bare /></Over> : <Shield {...p} />
}
function Shield({ motif, color, size, bare }: { motif: string; color: string; size: number; bare?: boolean }) {
  const d = 'M50 4C70 4 90 12 92 30C94 62 78 84 50 96C22 84 6 62 8 30C10 12 30 4 50 4Z'
  return <Svg viewBox="0 0 100 100" width={size} height={size}><Path d={d} fill={shade(color, .2)} /><G transform="translate(6 5.5) scale(0.88)"><Path d={d} fill={tint(color, .78)} /></G><G transform="translate(9 8.5) scale(0.82)"><Path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeDasharray="4 2.5" /></G>{!bare && <G transform="translate(22 17) scale(1.16)">{shapes(drawingOf(motif))}</G>}</Svg>
}
const pine = 'M0-70L16-44H9L24-22H15L32 0H-32L-15-22H-24L-9-44H-16Z'
const trees = (list: number[][], fill: string) => list.map(([x, y, s]) => <G key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`}><Rect x={-2} y={-3} width={4} height={9} fill="#6d4f39" /><Path d={pine} fill={fill} /></G>)
/** Layered hills and pines along the foot of a page. */
export function Woods({ width, height }: { width: number; height: number }) {
  return (
    <Svg viewBox="0 0 612 240" width={width} height={height} preserveAspectRatio="none">
      <Path d="M0 110L90 50L160 90L260 30L360 95L450 48L540 90L612 60V240H0Z" fill={c.soft} />
      <Path d="M0 140C120 100 200 150 330 130S540 110 612 135V240H0Z" fill={c.light} />{trees([[40, 140, .5], [95, 138, .38], [180, 146, .5], [290, 144, .42], [370, 138, .52], [470, 132, .4], [560, 136, .5]], c.leaf)}
      <Path d="M0 178C140 150 260 190 380 172S560 160 612 172V240H0Z" fill={c.leaf} />
      <Path d="M0 212C160 190 300 220 430 204S580 200 612 206V240H0Z" fill={c.forest} />{trees([[28, 228, 1.3], [88, 234, .9], [585, 230, 1.35], [528, 234, .9]], c.deep)}
    </Svg>)
}

export const st = StyleSheet.create({
  // Line height must never be set on a page: fixed headers inherit it and it compounds on every page.
  page: { fontFamily: 'Nunito', color: c.deep, paddingTop: 62, paddingBottom: 56, paddingHorizontal: 50 },
  head: { position: 'absolute', top: 24, left: 50, right: 50, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8.5, color: c.moss, borderBottom: `0.75pt solid ${c.soft}`, paddingBottom: 5 },
  foot: { position: 'absolute', bottom: 24, left: 50, right: 50, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8.5, color: c.moss, borderTop: `0.75pt solid ${c.soft}`, paddingTop: 5 },
  h: { fontFamily: 'Bitter', fontWeight: 700, lineHeight: 1.2 },
})
export function Running({ left, right }: { left: string; right: string }) {
  return <><View style={st.head} fixed><Text>{left}</Text><Text>{right}</Text></View><View style={st.foot} fixed><Text>Forest Wildlings  |  Explore. Learn. Serve. Grow.</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} /></View></>
}
const Bold = ({ s }: { s: string }) => <>{runs(s).map((r, i) => r.bold ? <Text key={i} style={{ fontWeight: 700 }}>{r.text}</Text> : r.text)}</>
export const Lines = ({ n, gap }: { n: number; gap: number }) => <>{Array.from({ length: n }, (_, i) => <View key={i} style={{ height: gap, borderBottom: `0.75pt solid ${c.sage}` }} />)}</>
const Tick = ({ s }: { s: number }) => <View style={{ width: s, height: s, border: `1.2pt solid ${c.forest}`, borderRadius: 2.5, marginTop: 2, marginRight: 8 }} />

/** Print version of a chapter, sized for the reader's age. */
export function Body({ body, size, color = c.forest }: { body: string; size: number; color?: string }) { return <Blocks blocks={parse(body)} size={size} color={color} /> }
/** Book pictures are private, so they are fetched as the person asking for the book. The export script, which has no such person, sets its own way. */
export const pictures = { load: async (name: string): Promise<{ data: Buffer; format: 'jpg' }> => {
  const { data } = await (await (await import('@/lib/supabase/server')).db()).storage.from('book-images').download(name)
  if (!data) throw new Error('A guidebook picture is missing')
  return { data: Buffer.from(await data.arrayBuffer()), format: 'jpg' as const }
} }
const high = { small: 150, normal: 270, large: 430 }
function Blocks({ blocks, size, color, half }: { blocks: Block[]; size: number; color: string; half?: boolean }) {
  const gap = size * .75, rule = size < 11 ? 21 : size * 2
  return <>{blocks.map((b, i) => {
    switch (b.t) {
      case 'h': return <Text key={i} minPresenceAhead={70} style={[st.h, { fontSize: size * 1.28, marginTop: gap * 1.3, marginBottom: gap * .55, color: shade(color, .3) }]}>{b.text}</Text>
      case 'p': return <Text key={i} style={{ fontSize: size, lineHeight: 1.45, marginBottom: gap }} orphans={2} widows={2}><Bold s={b.text} /></Text>
      case 'quote': return <View key={i} wrap={false} style={{ borderLeft: `3pt solid ${tint(color, .3)}`, paddingLeft: 10, marginBottom: gap }}><Text style={{ fontSize: size, lineHeight: 1.45, fontStyle: 'italic' }}>{b.text}</Text></View>
      case 'safety': return <View key={i} wrap={false} style={{ backgroundColor: '#f6ebe4', border: '1pt solid #b37b65', borderRadius: 6, padding: 9, marginBottom: gap, flexDirection: 'row' }}><Text style={{ fontWeight: 700, color: c.clay, fontSize: size * .95, marginRight: 8 }}>Safety</Text><Text style={{ fontSize: size * .95, lineHeight: 1.4, flex: 1 }}><Bold s={b.text} /></Text></View>
      case 'ul': case 'ol': case 'check': { const two = b.t === 'check' && b.items.length > 12 && b.items.every(t => t.length < 45)
        return <View key={i} style={{ marginBottom: gap, flexDirection: two ? 'row' : 'column', flexWrap: two ? 'wrap' : 'nowrap' }}>{b.items.map((t, j) => <View key={j} wrap={false} style={{ flexDirection: 'row', marginBottom: gap * .4, width: two ? '50%' : '100%' }}>{b.t === 'check' ? <Tick s={size * .9} /> : b.t === 'ol' ? <Text style={{ width: size * 1.9, fontSize: size, lineHeight: 1.45, fontWeight: 700, color: shade(color, .25) }}>{j + 1}.</Text> : <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: color, marginTop: size * .55, marginRight: 8, marginLeft: 3 }} />}<Text style={{ fontSize: size, lineHeight: 1.45, flex: 1 }}><Bold s={t} /></Text></View>)}</View> }
      case 'lines': return <View key={i} style={{ marginBottom: gap * 1.4 }}><Lines n={b.n} gap={rule} /></View>
      case 'box': return <View key={i} wrap={false} style={{ height: b.h, border: `1.4pt solid ${tint(color, .25)}`, borderRadius: 10, padding: 8, marginBottom: gap * 1.2 }}><Text style={{ fontSize: Math.min(size, 11), color: c.moss }}>{b.label}</Text></View>
      case 'art': return <View key={i} style={{ alignItems: 'center', marginVertical: gap * 2 }}><Motif name={b.motif} size={drawn[b.size ?? 'normal'] * (half ? 1 : 1.44)} /></View>
      // eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text
      case 'photo': return <View key={i} wrap={false} style={{ marginVertical: gap }}><Image src={() => pictures.load(b.src)} style={{ height: high[b.size] * (half ? .7 : 1), width: '100%', objectFit: 'contain' }} /></View>
      case 'side': return <View key={i} style={{ flexDirection: 'row', gap: 18, marginBottom: gap }}><View style={{ flex: 1 }}><Blocks blocks={b.a} size={size} color={color} half /></View><View style={{ flex: 1 }}><Blocks blocks={b.b} size={size} color={color} half /></View></View>
      case 'grid': { const n = b.cells.length, cols = n <= 3 ? n : n === 4 ? 4 : n % 4 === 0 ? 4 : 3, big = cols === 3 ? 74 : 60
        return <View key={i} style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: gap * 1.3 }}>{b.cells.map((x, j) => <View key={j} wrap={false} style={{ width: `${100 / cols}%`, border: `0.75pt solid ${c.deep}`, padding: 7, alignItems: 'center' }}><View style={{ position: 'absolute', top: 6, right: 6, width: 12, height: 12, border: `1.2pt solid ${c.forest}`, borderRadius: 3 }} /><Motif name={x.motif} size={big} /><Text style={{ fontSize: Math.min(size, 12), fontWeight: 700, textAlign: 'center', marginTop: 3 }}>{x.label}</Text></View>)}</View> }
      // Borders sit on the cells: a bordered container that splits across pages crashes the renderer.
      case 'table': return <View key={i} style={{ marginBottom: gap * 1.4 }}><View wrap={false} minPresenceAhead={60} style={{ flexDirection: 'row', backgroundColor: tint(color, .8) }}>{b.head.map((h, k) => <Text key={h} style={{ flex: 1, padding: 5, fontSize: Math.min(size, 10.5) * .92, fontWeight: 700, lineHeight: 1.2, border: `1pt solid ${c.moss}`, borderLeftWidth: k ? 0 : 1 }}>{h}</Text>)}</View>{Array.from({ length: b.rows }, (_, r) => <View key={r} wrap={false} style={{ flexDirection: 'row', height: b.rows > 12 ? 23 : 27 }}>{b.head.map((h, k) => <View key={h} style={{ flex: 1, borderRight: `1pt solid ${c.moss}`, borderBottom: `1pt solid ${c.moss}`, borderLeft: k ? undefined : `1pt solid ${c.moss}` }} />)}</View>)}</View>
    }
  })}</>
}
/** Rough height of a chapter, to keep short ones in one piece. */
const height = (l: Block[], size: number, wide = 1): number => l.reduce((h, b) => h + (b.t === 'side' ? Math.max(height(b.a, size, .5), height(b.b, size, .5)) + 10 : b.t === 'lines' ? b.n * 24 : b.t === 'box' ? b.h + 14 : b.t === 'table' ? (b.rows + 1) * 27 + 14 : b.t === 'grid' ? Math.ceil(b.cells.length / 3) * 115 : b.t === 'art' ? drawn[b.size ?? 'normal'] * 1.44 + 30 : b.t === 'photo' ? high[b.size] + 20 : ('items' in b ? b.items : [b.text]).reduce((n, t) => n + Math.ceil(t.length / (980 * wide / size)) * size * 1.45 + 5, 6)), 0)
export const fits = (body: string, size: number) => 76 + height(parse(body), size) < 560
