import Link from 'next/link'
import { addPage, deletePage, hidePage } from '@/app/actions/pages'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { Card, Input, More, PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
import { nameOf } from '@/site/defaults'
import { pageNames } from '@/site/spec'
export default async function Pages() {
  const me = await requirePerm('pages.manage'), s = await db()
  const [{ data }, { data: drafts }] = await Promise.all([s.from('site_pages').select('id, path, builtin, title, live_version, published_at'), s.from('site_page_drafts').select('page_id, version, updated_at, title:data->root->props->>title')])
  const at = (p: string) => { const i = pageNames.findIndex(([x]) => x === p); return i < 0 ? 99 : i }
  const list = (data ?? []).map(p => ({ ...p, draft: drafts?.find(d => d.page_id === p.id) })).sort((a, b) => at(a.path) - at(b.path) || a.path.localeCompare(b.path))
  const row = (p: typeof list[number]) => { const name = nameOf(p.path) ?? (p.title || p.draft?.title || p.path); return <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-pale py-3 last:border-0">
    <div className="min-w-0"><h3>{name}</h3><p className="muted text-sm">{p.path} · {p.published_at ? <>Published <When at={p.published_at} dateOnly /></> : p.builtin ? 'Original design' : 'Not public yet'}</p>{p.draft && p.draft.version !== p.live_version && <p className="tag tag-clay mt-1">Changes not published</p>}</div>
    <div className="flex flex-wrap items-center gap-2"><Link className="btn btn-sm" href={`/admin/pages/${p.id}`} aria-label={`Edit ${name}`}>Edit</Link>{(p.builtin || p.published_at) && <Link className="btn btn-sm btn-line" href={p.path} aria-label={`View ${name}`}>View</Link>}<Link className="btn btn-sm btn-line" href={`/admin/pages/${p.id}/history`} aria-label={`Old versions of ${name}`}>Old versions</Link>
      {!p.builtin && p.published_at && <Form action={hidePage} hidden={{ id: p.id }} submit="Take down" small tone="line" confirm={`Take “${name}” off the public site? You can publish it again later.`} />}
      {!p.builtin && me.perms.has('records.delete') && <Form action={deletePage} hidden={{ id: p.id }} submit="Delete" small tone="line" confirm={`Delete “${name}” and all its old versions? This cannot be undone.`} />}</div></li> }
  const own = list.filter(p => !p.builtin)
  return <><PageHead title="Public Pages">Change any public page by dragging blocks around. Nothing changes for visitors until you press Publish. The editor is easiest on a computer or a tablet.</PageHead><div className="grid gap-6">
    <Card title="Pages you have added">{own.length ? <ul>{own.map(row)}</ul> : <p className="muted">None yet.</p>}<More label="Add a page"><Form action={addPage} submit="Make the page" className="grid gap-4 max-w-md"><Input label="Name" name="title" required maxLength={80} /><Input label="Address" name="address" required maxLength={50} placeholder="summer-camp" hint="The last part of the web address, in small letters" /></Form></More></Card>
    <Card title="Pages that came with the site"><ul>{list.filter(p => p.builtin).map(row)}</ul></Card>
  </div></>
}
