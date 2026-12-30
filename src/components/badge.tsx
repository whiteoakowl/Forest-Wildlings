import Link from 'next/link'
import { drawingOf } from './motifs'

/** Uploaded badge and level pictures. The database only accepts plain file names. */
export const artUrl = (file?: string | null) => file ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalog/${file}` : undefined

const mix = (hex: string, amt: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - Math.abs(amt)) + (amt > 0 ? 255 : 0) * Math.abs(amt)).toString(16).padStart(2, '0')).join('')

/** An embroidered-style patch: merrowed edge, stitched ring, twill field and an original motif. */
export function Patch({ motif, color = '#5F8460', size = 96, label, stage, art, faded }: { motif: string; color?: string; size?: number; label?: string; stage?: string; art?: string | null; faded?: boolean }) {
  const pips = { discover: 1, develop: 2, master: 3 }[stage ?? ''] ?? 0
  const id = `tw${color.slice(1)}`
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={faded ? { opacity: .4, filter: 'grayscale(.7)' } : undefined} className="max-w-full h-auto shrink-0">
      <defs><pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill={mix(color, .72)} /><rect width="1.4" height="4" fill={mix(color, .66)} /></pattern></defs>
      <circle cx="50" cy="51.5" r="48" fill="rgb(51 66 57 / .18)" />
      <circle cx="50" cy="50" r="48" fill={mix(color, -.18)} />
      <circle cx="50" cy="50" r="45.5" fill="none" stroke={mix(color, .28)} strokeWidth="5" strokeDasharray="1.7 1.1" />
      <circle cx="50" cy="50" r="41" fill={`url(#${id})`} />
      <circle cx="50" cy="50" r="38" fill="none" stroke={color} strokeWidth="1.2" strokeDasharray="3 2" />
      {art ? <image href={artUrl(art)} x="13" y="13" width="74" height="74" preserveAspectRatio="xMidYMid slice" style={{ clipPath: 'circle(50%)' }} /> : <g transform="translate(20 19) scale(1.25)" dangerouslySetInnerHTML={{ __html: drawingOf(motif) }} />}
      {Array.from({ length: pips }, (_, i) => <path key={i} transform={`translate(${50 + (i - (pips - 1) / 2) * 10} 88)`} d="M0-5L1.5-1.5L5-1.2L2.3 1.2L3.1 5L0 3L-3.1 5L-2.3 1.2L-5-1.2L-1.5-1.5Z" fill="#f6d77a" stroke="#7a5236" strokeWidth=".7" />)}
    </svg>
  )
}
/** Level emblems use an arched shield so they are never mistaken for badges. */
export function Emblem({ motif, color, size = 72, art }: { motif: string; color: string; size?: number; art?: string | null }) {
  const d = 'M50 4C70 4 90 12 92 30C94 62 78 84 50 96C22 84 6 62 8 30C10 12 30 4 50 4Z'
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="shrink-0">
      <path d={d} fill={mix(color, -.2)} /><path d={d} fill={mix(color, .74)} transform="translate(6 5.5) scale(.88)" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" strokeDasharray="4 2.5" transform="translate(9 8.5) scale(.82)" />
      {art ? <image href={artUrl(art)} x="16" y="11" width="68" height="68" preserveAspectRatio="xMidYMid slice" style={{ clipPath: 'circle(50%)' }} /> : <g transform="translate(22 17) scale(1.16)" dangerouslySetInnerHTML={{ __html: drawingOf(motif) }} />}
    </svg>
  )
}
export function ForestMasterPatch({ size = 200 }: { size?: number }) {
  return (
    <svg viewBox="0 0 200 210" width={size} height={size * 1.05} role="img" aria-label="Forest Master Award patch" className="max-w-full h-auto">
      <path d="M100 6C140 6 176 20 184 46C190 116 160 168 100 200C40 168 10 116 16 46C24 20 60 6 100 6Z" fill="#8a6420" />
      <path d="M100 6C140 6 176 20 184 46C190 116 160 168 100 200C40 168 10 116 16 46C24 20 60 6 100 6Z" fill="none" stroke="#e3bd62" strokeWidth="7" strokeDasharray="2.4 1.6" transform="translate(4 4) scale(.96)" />
      <path d="M100 6C140 6 176 20 184 46C190 116 160 168 100 200C40 168 10 116 16 46C24 20 60 6 100 6Z" fill="#334239" transform="translate(12 12) scale(.88)" />
      {[[52, 50], [148, 50], [76, 34], [124, 34], [100, 28]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M0-6L1.8-1.8L6-1.5L2.8 1.5L3.8 6L0 3.6L-3.8 6L-2.8 1.5L-6-1.5L-1.8-1.8Z" fill="#f0cf7a" />)}
      <g transform="translate(52 42) scale(2)" dangerouslySetInnerHTML={{ __html: drawingOf('tree') }} />
      <path d="M8 136L30 128H170L192 136L182 150L192 168L166 162H34L8 168L18 150Z" fill="#b37b65" stroke="#f0cf7a" strokeWidth="2" />
      <text x="100" y="152" textAnchor="middle" fontFamily="Bitter Variable, Georgia, serif" fontWeight="800" fontSize="18" fill="#fff">FOREST MASTER</text>
    </svg>
  )
}
export function BadgeCard({ b, stage, note }: { b: { slug: string; name: string; motif: string; artwork_path?: string | null; badge_categories: { color: string } | null }; stage?: string; note?: string }) {
  return (
    <Link href={`/badges/${b.slug}`} className="flex flex-col items-center text-center gap-2 p-3 rounded-2xl hover:bg-white hover:shadow-soft transition">
      <Patch motif={b.motif} color={b.badge_categories?.color} size={104} stage={stage} art={b.artwork_path} />
      <span className="font-bold leading-tight">{b.name}</span>
      {note && <span className="muted text-sm leading-tight">{note}</span>}
    </Link>
  )
}
