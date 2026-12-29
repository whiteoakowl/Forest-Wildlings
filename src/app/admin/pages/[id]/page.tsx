import { notFound } from 'next/navigation'
import { PageEditor } from '@/components/page-editor'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { cleanPage } from '@/site/clean'
import { defaults, nameOf } from '@/site/defaults'
import { editorParts } from '@/site/page'
import { working } from '@/site/spec'
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requirePerm('pages.manage'); const { id } = await params, s = await db()
  const [{ data: page }, { data: draft }, { data: others }] = await Promise.all([s.from('site_pages').select('*').eq('id', id).maybeSingle(), s.from('site_page_drafts').select('data, version').eq('page_id', id).maybeSingle(), s.from('site_pages').select('path, title').eq('builtin', false).not('data', 'is', null)])
  if (!page) notFound()
  return <PageEditor key={`${id}-${draft?.version ?? 0}`} id={id} path={page.path} name={nameOf(page.path) ?? page.title} own={!page.builtin} version={draft?.version ?? 0} data={cleanPage(draft?.data ?? page.data ?? defaults[page.path], page.path)} parts={await editorParts(page.path)} main={working[page.path]} others={(others ?? []).map(o => [o.path, o.title])} />
}
