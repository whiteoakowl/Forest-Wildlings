import Link from 'next/link'

const tree = (x: number, y: number, s: number, f: string) => <g key={`${x}${y}${s}`} transform={`translate(${x} ${y}) scale(${s})`} fill={f}><rect x="-2" y="-4" width="4" height="8" fill="#6d4f39" /><path d="M0-70L16-44H9L24-22H15L32 0H-32L-15-22H-24L-9-44H-16Z" /></g>
const child = (x: number, y: number, s: number, f: string, flip = false) => (
  <g key={x} transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill={f}>
    <circle cx="0" cy="-34" r="6.5" /><path d="M-8-37C-8-46 8-46 8-37L12-35H-9Z" /><rect x="-14" y="-28" width="9" height="16" rx="4" />
    <path d="M-6-27H5C9-20 7-14 6-10L12 0H7L0-10L-7 0H-12L-6-12Z" /><path d="M5-25L15-17L13-14L3-20Z" />
  </g>)
export function LogoMark({ size = 44, light }: { size?: number; light?: boolean }) {
  const f = light ? '#f2f3f0' : '#334239', a = light ? '#a4c2a3' : '#729872'
  return (
    <svg viewBox="0 0 100 80" width={size * 1.25} height={size} aria-hidden>
      <circle cx="62" cy="34" r="24" fill="#ddcfbf" opacity={light ? .35 : 1} />
      {tree(16, 66, .82, f)}{tree(33, 66, .58, a)}
      {child(48, 66, .5, f)}{child(64, 64, .66, f)}{child(83, 62, .84, f)}
      <path d="M2 70C30 60 70 62 98 64C80 74 24 78 2 70Z" fill={a} />
    </svg>)
}
export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 no-underline" aria-label="Forest Wildlings home">
      <LogoMark light={light} />
      <span className={`font-serif font-extrabold leading-[1.05] text-lg ${light ? 'text-white' : 'text-deep'}`}>Forest<br />Wildlings</span>
    </Link>)
}
/** Original layered woodland scene used behind the home page and portal headers. */
export function Woodland({ className = '', walkers = true }: { className?: string; walkers?: boolean }) {
  const row = (n: number, y: number, s: number, f: string, seed: number) => Array.from({ length: n }, (_, i) => { const j = Math.sin((i + 1) * seed) ; return tree(i * (1440 / (n - 1)) + j * 26, y + j * 8, s * (1 + j * .22), f) })
  return (
    <svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c7d7c6" /><stop offset=".55" stopColor="#ece4d6" /><stop offset="1" stopColor="#ddcfbf" /></linearGradient>
        <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dfe7e1" /><stop offset="1" stopColor="#a9c0b8" /></linearGradient>
      </defs>
      <rect width="1440" height="620" fill="url(#sky)" /><circle cx="1010" cy="150" r="62" fill="#f8efdc" /><circle cx="1010" cy="150" r="104" fill="#f8efdc" opacity=".35" />
      <path d="M0 330L170 210L300 280L470 150L640 290L820 190L990 290L1170 170L1310 260L1440 200V620H0Z" fill="#a9b9ad" />
      <path d="M0 380L220 280L420 350L650 260L870 350L1100 270L1290 340L1440 300V620H0Z" fill="#8aa390" />
      <path d="M0 400C300 380 420 420 700 405S1200 385 1440 405V620H0Z" fill="url(#lake)" />
      <path d="M560 436h170M640 452h220M820 430h140M470 462h90" stroke="#fff" strokeWidth="3" opacity=".5" strokeLinecap="round" />
      <path d="M0 440C240 410 460 470 720 470S1220 420 1440 445V620H0Z" fill="#729872" />{row(19, 466, .85, '#5f8460', 7.3)}
      <path d="M0 520C300 470 560 530 820 520S1260 480 1440 505V620H0Z" fill="#516f55" />
      <path d="M1440 620H620C760 580 800 560 930 540S1120 512 1150 494C1190 512 1130 536 1080 552S1010 590 1190 620Z" fill="#cdb698" />
      {[[40, 590, 2.6], [140, 604, 1.9], [235, 600, 1.4], [1395, 600, 2.7], [1300, 608, 1.9], [1225, 604, 1.2]].map(([x, y, s]) => tree(x, y, s, '#334239'))}
      {walkers && <>{child(900, 556, 1.05, '#2b382f', true)}{child(950, 552, 1.3, '#2b382f', true)}{child(1006, 546, 1.55, '#2b382f', true)}{child(1070, 540, 1.95, '#2b382f', true)}</>}
      {[[330, 580], [420, 596], [520, 584], [1160, 588]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M-5 0H5L4-12H-4Z" fill="#f2f3f0" /><path d="M-15-11C-13-26 13-26 15-11Z" fill="#b37b65" /><circle cx="-4" cy="-17" r="2" fill="#f2f3f0" /><circle cx="5" cy="-15" r="1.6" fill="#f2f3f0" /></g>)}
    </svg>)
}
export function Sprig({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 80 24" className={className} width="80" height="24" aria-hidden><path d="M4 12H76" stroke="#729872" strokeWidth="1.6" /><g fill="#a4c2a3">{[14, 26, 54, 66].map((x, i) => <g key={x}><path d={`M${x} 12c${i < 2 ? 6 : -6}-9 ${i < 2 ? 10 : -10}-8 ${i < 2 ? 11 : -11}-8c0 5-4 8-${i < 2 ? 11 : -11} 8Z`.replace('--', '')} /><path d={`M${x} 12q5 9 11 8q-3-8-11-8Z`} /></g>)}</g><path d="M40 5l2 5 5 .4-4 3.4 1.3 5.2L40 16.200l-4.300 2.800 1.300-5.200-4-3.400 5-.4Z" fill="#d9a94a" /></svg>
}
