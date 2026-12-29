import Link from 'next/link'
import { notFound } from 'next/navigation'
import { originalPage, restorePage } from '@/app/actions/pages'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { Card, Empty, PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { nameOf } from '@/site/defaults'
export default async function Versions({ params }: { params: Promise<{ id: string }> }) {
  await requirePerm('pages.manage'); const { id } = await params, s = await db()
  const [{ data: page }, { data }] = await Promise.all([s.from('site_pages').select('path, title, builtin').eq('id', id).maybeSingle(), s.from('site_page_versions').select('id, created_at, profiles(full_name)').eq('page_id', id).order('id', { ascending: false }).limit(100)])
  if (!page) notFound()
  const ask = 'Open this version in the editor? It replaces any changes you have not published. Visitors see nothing new until you publish.'
  return <><PageHead title={`Old versions of ${nameOf(page.path) ?? (page.title || page.path)}`} action={<Link className="btn btn-line" href="/admin/pages">All pages</Link>}>Every version you publish is kept here.</PageHead><div className="grid gap-6">
    {data?.length ? <Card><ol>{data.map((v, i) => <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-pale py-3 last:border-0"><p><strong><When at={v.created_at} /></strong>{i === 0 && <span className="tag ml-2">Newest</span>}<br /><span className="muted">{v.profiles?.full_name}</span></p><Form action={restorePage} hidden={{ version: v.id }} submit="Open in the editor" small tone="line" confirm={ask} /></li>)}</ol></Card> : <Empty>Nothing has been published from the editor yet.</Empty>}
    {page.builtin && <Card title="The original design"><p className="mb-4">The page as it was when the site was built.</p><Form action={originalPage} hidden={{ id }} submit="Open the original in the editor" small tone="line" confirm={ask} /></Card>}
  </div></>
}
