/* eslint-disable @next/next/no-img-element */
import { report } from '@/app/actions/family'
import { signed } from '@/lib/storage'
import { db } from '@/lib/supabase/server'
import { Form } from './form'
import { Empty, Input, More } from './ui'
/** Private albums. A photo appears only when every child tagged in it has permission. */
export async function Gallery({ groups, canReport }: { groups: { id: string; name: string }[]; canReport?: boolean }) {
  const { data } = await (await db()).from('photo_albums').select('*, photos(*)').in('group_id', groups.map(g => g.id)).order('created_at', { ascending: false })
  const albums = (data ?? []).filter(a => a.photos.length), url = await signed('group-photos', albums.flatMap(a => a.photos.map(p => p.path)))
  if (!albums.length) return <Empty>No photos to show yet.</Empty>
  return <div className="grid gap-10">{albums.map(a => <section key={a.id}><h2>{a.title}</h2><p className="muted mb-3">{groups.find(g => g.id === a.group_id)?.name}</p><ul className="grid gap-4 grid-cols-2 lg:grid-cols-3">{a.photos.filter(p => url[p.path]).map(p => <li key={p.id} className="card p-3! grid gap-2 content-start"><img src={url[p.path]} alt={p.caption || 'Group photo'} loading="lazy" className="rounded-xl aspect-[4/3] object-cover w-full" /><p>{p.caption}</p>{canReport && <More label="Ask for removal"><Form action={report} hidden={{ group: a.group_id, photo: p.id }} submit="Send" small><Input label="Reason" name="reason" required minLength={3} /></Form></More>}</li>)}</ul></section>)}</div>
}
