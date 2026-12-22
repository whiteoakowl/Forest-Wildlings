'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
export function NavLinks({ items, plain }: { items: [string, string][]; plain?: boolean }) {
  const path = usePathname()
  const best = items.map(i => i[0].split('?')[0]).filter(h => path === h || path.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0]
  return <ul className="grid gap-0.5">{items.map(([h, t]) => { const on = h.split('?')[0] === best, cls = `block px-3 py-2.5 rounded-lg font-semibold ${on ? 'bg-forest text-white' : 'hover:bg-soft/60'}`
    return <li key={h}>{plain ? <a href={h} className={cls} aria-current={on ? 'page' : undefined}>{t}</a> : <Link href={h} className={cls} aria-current={on ? 'page' : undefined}>{t}</Link>}</li> })}</ul>
}
