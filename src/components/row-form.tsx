import { saveRow } from '@/app/actions/admin'
import { getAllLevels, getLevels } from '@/lib/content'
import { resources } from '@/lib/resources'
import { db } from '@/lib/supabase/server'
import { PictureField } from './file-field'
import { Form } from './form'
import { Area, Check, Input, LevelChecks, Select } from './ui'
export async function RowForm({ resource, row }: { resource: string; row?: Record<string, unknown> }) {
  const r = resources[resource], s = await db(), choices: Record<string, (string | number)[][]> = {}
  await Promise.all(r.fields.flatMap(f => f.from ?? []).map(async t => { if (t === 'levels') choices[t] = (await (r.table === 'guidebooks' ? getAllLevels() : getLevels())).map(l => [l.id, l.name]); else if (t === 'pillars') choices[t] = ((await s.from('pillars').select('key, name').order('position')).data ?? []).map(x => [x.key, x.name]); else choices[t] = ((await s.from(t).select('id, name').order('id')).data ?? []).map(x => [x.id, x.name]) }))
  const levels = r.fields.some(f => f.t === 'levels') ? await (r.table === 'badges' ? getAllLevels() : getLevels()) : []
  return <Form action={saveRow} hidden={{ resource, row: row ? String(row[r.pk ?? 'id']) : '' }} submit={row ? 'Save changes' : `Create ${r.one}`} className="grid gap-5 max-w-3xl">{r.fields.filter(f => !row || !f.once).map(f => {
    const v = row?.[f.n], p = { label: f.l, name: f.n, hint: f.hint, required: f.req }
    switch (f.t) {
      case 'area': return <Area key={f.n} {...p} rows={4} defaultValue={String(v ?? '')} />
      case 'lines': return <Area key={f.n} {...p} rows={Math.max(3, ((v as string[]) ?? []).length + 1)} defaultValue={((v as string[]) ?? []).join('\n')} />
      case 'levels': return <LevelChecks key={f.n} levels={levels} name={`${f.n}[]`} value={(v as number[]) ?? (r.table === 'badges' ? levels.map(l => l.id) : [])} />
      case 'bool': return <Check key={f.n} name={f.n} defaultChecked={!!v}>{f.l}</Check>
      case 'select': return <Select key={f.n} {...p} blank={f.none} options={f.opts ?? choices[f.from!] ?? []} defaultValue={String(v ?? '')} />
      case 'image': return <PictureField key={f.n} name={f.n} label={f.l} hint={f.hint} secret={f.secret} px={f.px} saved={v ? String(v) : ''} />
      case 'money': return <Input key={f.n} {...p} type="number" step="0.01" min="0.5" defaultValue={v == null ? '' : (Number(v) / 100).toFixed(2)} />
      default: return <Input key={f.n} {...p} type={f.t === 'num' ? 'number' : f.t === 'date' ? 'date' : 'text'} defaultValue={v == null ? '' : String(v)} />
    }
  })}</Form>
}
