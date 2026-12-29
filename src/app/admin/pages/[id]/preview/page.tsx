import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SiteFooter, SiteHeader } from '@/components/site-header'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { cleanPage } from '@/site/clean'
import { defaults } from '@/site/defaults'
import { PageView } from '@/site/page'
/** The draft as visitors would see it. Only content staff can open it. */
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  await requirePerm('pages.manage'); const { id } = await params, s = await db()
  const [{ data: page }, { data: draft }] = await Promise.all([s.from('site_pages').select('path, data').eq('id', id).maybeSingle(), s.from('site_page_drafts').select('data').eq('page_id', id).maybeSingle()])
  if (!page) notFound()
  return <div className="fixed inset-0 z-50 overflow-auto bg-ivory"><p className="bg-clay text-white text-center p-2 font-bold">This is your draft. Visitors cannot see it. <Link className="underline" href={`/admin/pages/${id}`}>Back to editing</Link></p><SiteHeader /><PageView data={cleanPage(draft?.data ?? page.data ?? defaults[page.path], page.path)} path={page.path} /><SiteFooter /></div>
}
