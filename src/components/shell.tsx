import { cookies } from 'next/headers'
import Link from 'next/link'
import { Bell, LogOut, Menu } from 'lucide-react'
import { signOut } from '@/app/actions/auth'
import type { Viewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { offerCookie } from '@/lib/format'
import { AppOffer } from './app-support'
import { Logo } from './brand'
import { NavLinks } from './nav-links'

export type Nav = [string, string][]
export const familyNav: Nav = [['/family', 'Dashboard'], ['/family/children', 'Children'], ['/family/badges', 'Badges'], ['/family/calendar', 'Calendar and events'], ['/family/news', 'Announcements'], ['/family/messages', 'Group circle'], ['/family/photos', 'Photos'], ['/library', 'Guidebooks and printables'], ['/family/service', 'Volunteer hours'], ['/family/elders', 'Woodland Elders'], ['/shop', 'Shop'], ['/family/orders', 'Orders and membership'], ['/family/account', 'Account settings']]
export const childNav: Nav = [['/journey', 'My Wildling Journey'], ['/journey/badges', 'My Badges'], ['/library', 'My Guidebook'], ['/journey/adventures', 'My Adventures'], ['/journey/group', 'My Group'], ['/journey/journal', 'My Journal'], ['/journey/achievements', 'My Achievements']]
export const leaderNav = (g: string): Nav => [['', 'Dashboard'], ['/group', 'My Group'], ['/members', 'Members'], ['/families', 'Families'], ['/events', 'Events and Calendar'], ['/announcements', 'Announcements'], ['/news', 'Group News'], ['/photos', 'Photos and Albums'], ['/messages', 'Group Communications'], ['/all-badges', 'Badges'], ['/badges', 'Badge Management'], ['/badge-log', 'Badge Log'], ['/approvals', 'Achievement Approvals'], ['/service', 'Volunteer Hours'], ['/attendance', 'Attendance'], ['/resources', 'Guidebooks and Resources'], ['/orders', 'Shop and Orders'], ['/reports', 'Reports'], ['/settings', 'Group Settings']].map(([h, t]) => [`/leader/${g}${h}`, t])
export function portalsFor(me: Viewer): Nav {
  if (me.isChild) return []
  return [...(me.perms.size ? [['/admin', 'Headquarters']] : []), ...(me.leads.length || me.regions.length || me.perms.has('groups.manage') ? [['/leader', 'Leader portal']] : []), ['/family', 'Family portal']] as Nav
}
export async function Shell({ me, name, nav, children, big }: { me: Viewer; name: string; nav: Nav; children: React.ReactNode; big?: boolean }) {
  const { count } = await (await db()).from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null)
  const offerApp = !(await cookies()).has(offerCookie(me.id))
  const others = portalsFor(me).filter(p => !nav.some(n => n[0] === p[0] || n[0].startsWith(`${p[0]}/`)))
  const foot = <><NavLinks items={[...others, ...(me.staff || me.leads.length ? [['/two-step', 'Two-step sign-in'] as [string, string]] : []), ['/app', 'Get the app'], ['/', 'Public website']]} /><form action={signOut}><button className="flex items-center gap-2 px-3 py-2.5 font-semibold w-full rounded-lg hover:bg-soft/60"><LogOut size={18} aria-hidden />Log out</button></form></>
  return <div className={`min-h-screen lg:grid lg:grid-cols-[17rem_1fr] ${big ? 'text-lg' : ''}`}>
    <aside className="hidden lg:flex flex-col gap-5 bg-pale border-r border-soft p-4 sticky top-0 h-screen overflow-auto no-print"><Logo /><p className="font-serif font-bold px-3 text-clay">{name}</p><nav aria-label={name}><NavLinks items={nav} /></nav><div className="mt-auto border-t border-soft pt-3">{foot}</div></aside>
    <div className="min-w-0"><header className="flex items-center justify-between gap-3 px-4 lg:px-8 h-16 border-b border-soft bg-ivory sticky top-0 z-30 no-print"><div className="lg:hidden"><Logo /></div><p className="hidden lg:block muted">Signed in as <strong>{me.name || me.child?.first_name || me.email}</strong></p>
      <div className="flex items-center gap-2"><Link href="/notifications" className="btn btn-sm btn-line relative" aria-label={`Notifications, ${count ?? 0} unread`}><Bell size={18} aria-hidden />{!!count && <span>{count}</span>}</Link>
        <details className="lg:hidden relative"><summary className="list-none btn btn-sm btn-line min-h-11!"><Menu size={20} aria-hidden />Menu</summary><nav aria-label={`${name} menu`} className="absolute right-0 top-13 w-[min(20rem,calc(100vw-2rem))] max-h-[75vh] overflow-auto card p-3!"><p className="font-serif font-bold px-3 pb-2 text-clay">{name}</p><NavLinks items={nav} plain /><div className="border-t border-soft mt-2 pt-2">{foot}</div></nav></details></div></header>
      <main id="main" className="px-4 lg:px-8 py-8 max-w-[1200px]">{offerApp && <AppOffer key={me.id} />}{children}</main></div></div>
}
