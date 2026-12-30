import { WildlingsPatch } from '@/components/badge'
import { PrintButton } from '@/components/print-button'
import { Table } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { day, hours, sum } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Report() {
  const me = await requireFamily(), { data } = await (await db()).from('service_submissions').select('*, children(first_name, last_name), groups(name)').eq('family_id', me.familyId).eq('status', 'approved').order('served_on')
  return <><div className="flex justify-between mb-6"><WildlingsPatch size={96} /><PrintButton /></div><h1 className="text-2xl!">Record of community service</h1><p className="mb-6">{me.familyName}. Approved hours: <strong>{hours(sum((data ?? []).map(r => r.hours)))}</strong>. Printed {day(new Date())}.</p><Table head={['Date', 'Volunteer', 'Project', 'Approved by group', 'Hours']} empty="No approved hours yet.">{(data ?? []).map(r => <tr key={r.id}><td>{day(r.served_on)}</td><td>{r.children ? `${r.children.first_name} ${r.children.last_name}` : r.volunteer_name}</td><td>{r.project_name}</td><td>{r.groups?.name}</td><td>{r.hours}</td></tr>)}</Table></>
}
