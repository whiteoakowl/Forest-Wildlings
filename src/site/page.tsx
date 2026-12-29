import 'server-only'
import { cache, type ReactNode } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireViewer } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { Live, views, type P } from './blocks'
import { cleanPage, every } from './clean'
import { defaults } from './defaults'
import { live } from './live'
import { mains, type Filters } from './mains'
import { blocks, membersOnly, type Item, type PageData } from './spec'

/** The published version of a page, or its original design. Drafts are never read here. */
export const getPage = cache(async (path: string) => {
  const { data } = await (await db()).from('site_pages').select('data').eq('path', path).not('data', 'is', null).maybeSingle()
  return data ? { page: cleanPage(data.data, path), edited: true } : defaults[path] ? { page: defaults[path], edited: false } : null
})
/** Pages made in the editor that asked for a place in the menus. */
export const menuPages = cache(async () => (await (await db()).from('site_pages').select('path, title, menu').not('data', 'is', null).neq('menu', 'none').order('title').limit(30)).data ?? [])

export async function siteMeta(path: string): Promise<Metadata> {
  const got = await getPage(path)
  if (!got || (path === '/' && !got.edited)) return {}
  const { title, description } = got.page.root.props
  return { title: path === '/' ? { absolute: title } : title, ...(description && { description }) }
}
export async function SitePage({ path, filters }: { path: string; filters?: Filters }) {
  if (membersOnly.includes(path)) await requireViewer()
  return <PageView data={(await getPage(path) ?? notFound()).page} path={path} filters={filters} />
}
export async function PageView({ data, path, filters = {} }: { data: PageData; path: string; filters?: Filters }) {
  const wanted = new Map<string, ReactNode>()
  every(data.content, i => { if (live[i.type] || i.type === 'Main') wanted.set(i.type, null) })
  await Promise.all([...wanted.keys()].map(async t => wanted.set(t, await (t === 'Main' ? mains[path]?.(filters) : live[t]()))))
  let title = false
  every(data.content, i => { title ||= i.type === 'Hero' })
  const draw = (i: Item): ReactNode => {
    const p = { ...i.props } as unknown as P
    if (wanted.has(i.type)) { const node = wanted.get(i.type); return node ? <Live key={i.props.id} p={p}>{node}</Live> : null }
    // The words were cleaned by cleanPage, which lets through only plain formatting and safe links.
    for (const [k, f] of Object.entries(blocks[i.type].f)) if (f.k === 'rich') (p as Record<string, ReactNode>)[k] = <div dangerouslySetInnerHTML={{ __html: p[k] }} />
    const View = views[i.type]
    return <View key={i.props.id} p={p} slot={(name, className = '') => { const l = i.props[name] as Item[]; return l.length ? <div className={`slot ${className}`}>{l.map(draw)}</div> : null }} />
  }
  return <div className="page-root">{!title && <h1 className="sr-only">{data.root.props.title}</h1>}{data.content.map(draw)}</div>
}
/** Every live block, drawn once for the editor, which runs in the browser and cannot read the database itself. */
export async function editorParts(path: string) {
  const parts = await Promise.all([...Object.entries(live).map(async ([t, f]) => [t, await f()] as const), ...(mains[path] ? [mains[path]({}, true).then(n => ['Main', n] as const)] : [])])
  return Object.fromEntries(parts) as Record<string, ReactNode>
}
