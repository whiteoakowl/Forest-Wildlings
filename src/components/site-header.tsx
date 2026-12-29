import Link from 'next/link'
import { Menu, UserRound } from 'lucide-react'
import { getViewer, homeFor } from '@/lib/auth'
import { menuPages } from '@/site/page'
import { Logo } from './brand'

const nav = [['/about', 'About'], ['/levels', 'Levels'], ['/badges', 'Badges'], ['/guidebooks', 'Guidebooks'], ['/groups', 'Find a Group'], ['/events', 'Events'], ['/shop', 'Shop']]
const more = [['/philosophy', 'Our Philosophy'], ['/pillars', 'Six Pillars'], ['/traditions', 'Traditions'], ['/forest-master', 'Forest Master Award'], ['/start-a-group', 'Start a Group'], ['/pricing', 'Membership'], ['/leader-resources', 'Leader Resources'], ['/app', 'Get the app'], ['/faq', 'FAQ'], ['/contact', 'Contact']]

export async function SiteHeader() {
  const [me, extra] = await Promise.all([getViewer(), menuPages()]), own = extra.filter(p => p.menu === 'top').map(p => [p.path, p.title])
  const account = me ? <Link href={homeFor(me)} className="btn btn-sm btn-line"><UserRound size={16} aria-hidden />My portal</Link> : <Link href="/login" className="btn btn-sm btn-line"><UserRound size={16} aria-hidden />Log in</Link>
  return (
    <header className="bg-ivory/95 border-b border-sage/40 sticky top-0 z-40 backdrop-blur">
      <div className="wrap flex items-center justify-between gap-4 h-18">
        <Logo />
        <nav aria-label="Main" className="hidden lg:flex items-center gap-1">
          {nav.map(([h, t]) => <Link key={h} href={h} className="px-3 py-2 rounded-lg font-semibold hover:bg-soft">{t}</Link>)}
          {!!own.length && <details className="relative"><summary className="list-none px-3 py-2 rounded-lg font-semibold hover:bg-soft">More</summary><div className="absolute right-0 top-11 w-64 card p-3! grid">{own.map(([h, t]) => <a key={h} href={h} className="px-3 py-2 rounded-lg font-semibold hover:bg-pale">{t}</a>)}</div></details>}
        </nav>
        <div className="hidden lg:flex items-center gap-2">{account}{!me && <Link href="/register" className="btn btn-sm btn-clay">Join</Link>}</div>
        <details className="lg:hidden relative">
          <summary className="list-none btn btn-sm btn-line min-h-11!"><Menu size={20} aria-hidden />Menu</summary>
          <nav aria-label="Mobile" className="absolute right-0 top-13 w-[min(20rem,calc(100vw-2rem))] max-h-[75vh] overflow-auto card p-3! grid">
            {[...nav, ...own, ...more].map(([h, t]) => <a key={h} href={h} className="px-3 py-3 rounded-lg font-semibold hover:bg-pale">{t}</a>)}
            <div className="flex gap-2 p-2">{account}{!me && <Link href="/register" className="btn btn-sm btn-clay">Join</Link>}</div>
          </nav>
        </details>
      </div>
    </header>)
}
export async function SiteFooter() {
  const own = (await menuPages()).filter(p => p.menu === 'bottom').map(p => [p.path, p.title])
  const cols: [string, string[][]][] = [['Discover', [['/about', 'About'], ['/philosophy', 'Our Philosophy'], ['/pillars', 'Six Pillars'], ['/traditions', 'Traditions'], ['/forest-master', 'Forest Master Award'], ...own]], ['Take part', [['/groups', 'Find a Group'], ['/start-a-group', 'Start a Group'], ['/events', 'Events'], ['/shop', 'Shop'], ['/pricing', 'Membership and Pricing']]], ['Learn', [['/levels', 'Levels'], ['/badges', 'Badge Program'], ['/guidebooks', 'Guidebooks'], ['/leader-resources', 'Leader Resources']]], ['Help', [['/faq', 'FAQ'], ['/contact', 'Contact'], ['/privacy', 'Privacy and safety'], ['/login', 'Log in']]]]
  return (
    <footer className="bg-deep text-white/90 no-print">
      <div className="wrap py-12 grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)] grid-cols-2">
        <div className="col-span-2 md:col-span-1 grid gap-3 content-start"><Logo light /><p className="font-serif">Explore. Learn. Serve. Grow.</p></div>
        {cols.map(([t, ls]) => <nav key={t} aria-label={t}><h2 className="text-base! text-soft mb-2">{t}</h2><ul className="grid">{ls.map(([h, n]) => <li key={h}><Link href={h} className="inline-block py-1.5 hover:underline">{n}</Link></li>)}</ul></nav>)}
      </div>
    </footer>)
}
export function Hero({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <div className="bg-pale border-b border-soft"><div className="wrap py-10 md:py-14 grid gap-3"><h1>{title}</h1><div className="text-lg max-w-[62ch]">{children}</div>{action && <div className="flex flex-wrap gap-3 mt-2">{action}</div>}</div></div>
}
