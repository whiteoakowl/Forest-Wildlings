import { restoreVersion } from '@/app/actions/admin'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { Card, Empty, More, PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
const skip = ['_op', 'id', 'updated_at', 'created_at'], str = (v: unknown) => Array.isArray(v) ? v.join('\n') : String(v ?? '')
/** Also lists deleted chapters when given a book's id. */
export default async function History({ params }: { params: Promise<{ table: string; id: string }> }) {
  await requirePerm('curriculum.manage'); const { table, id } = await params, s = await db()
  let { data } = await s.from('content_versions').select('*').eq('table_name', table).eq('row_id', id).order('version', { ascending: false }).limit(100)
  const gone = table === 'guidebook_sections' && !data?.length
  if (gone) { const [{ data: d }, { data: live }] = await Promise.all([s.from('content_versions').select('*').eq('table_name', table).contains('data', { guidebook_id: id, _op: 'DELETE' }).order('created_at', { ascending: false }), s.from('guidebook_sections').select('id').eq('guidebook_id', id)]); data = (d ?? []).filter(x => !live?.some(l => l.id === x.row_id)) }
  const names = new Map((await s.from('profiles').select('id, full_name').in('id', [...new Set((data ?? []).flatMap(v => v.changed_by ?? []))])).data?.map(p => [p.id, p.full_name]))
  return <><PageHead title={gone ? 'Deleted chapters' : 'Version history'}>Nothing is lost. Restoring an old version adds a new one on top.</PageHead>{data?.length ? <ol className="grid gap-4">{data.map((v, i) => { const now = v.data as Record<string, unknown>, was = gone ? undefined : data[i + 1]?.data as Record<string, unknown> | undefined, diff = Object.keys(now).filter(k => !skip.includes(k) && (!was || str(now[k]) !== str(was[k]))); return <li key={v.id}><Card title={gone ? String(now.title) : `Version ${v.version}`} action={(i > 0 || gone) && <Form action={restoreVersion} hidden={{ version: v.id }} submit="Restore this version" small tone="line" confirm="Bring this version back?" />}><p className="muted"><When at={v.created_at} />, {v.changed_by ? names.get(v.changed_by) || 'an editor' : 'original content'}{was && `. Changed: ${diff.map(d => d.replaceAll('_', ' ')).join(', ') || 'nothing visible'}`}</p><More label={was ? 'See changes' : 'See content'}><dl className="grid gap-4">{diff.map(k => <div key={k}><dt className="font-bold capitalize">{k.replaceAll('_', ' ')}</dt><dd className="grid gap-2 md:grid-cols-2">{was && <div className="rounded-lg bg-[#f3e4dc] p-3 whitespace-pre-wrap text-sm max-h-80 overflow-auto"><strong>Before</strong><br />{str(was[k])}</div>}<div className="rounded-lg bg-pale p-3 whitespace-pre-wrap text-sm max-h-80 overflow-auto">{was && <><strong>After</strong><br /></>}{str(now[k])}</div></dd></div>)}</dl></More></Card></li> })}</ol> : <Empty>Nothing here.</Empty>}</>
}
