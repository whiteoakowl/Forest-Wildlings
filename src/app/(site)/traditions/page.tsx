import { Hero } from '@/components/site-header'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Traditions', description: 'The Gathering of Wildlings, the Great Forest Project and the ceremonies that mark our year.' }
export default async function Traditions() {
  const { data } = await (await db()).from('traditions').select('*').order('position')
  return <><Hero title="Traditions">The same few moments, every year, a little different each time because the children are.</Hero><div className="wrap band grid gap-8 md:grid-cols-2">{data?.map(t => <article key={t.id} className="card grid gap-2 content-start"><p className="muted font-bold">{t.season}</p><h2>{t.name}</h2><p className="font-serif text-lg">{t.summary}</p><p>{t.description}</p></article>)}</div></>
}
