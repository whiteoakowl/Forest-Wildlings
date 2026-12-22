import { ProgressEdit } from '@/components/progress-edit'
import { loadRecord } from '@/components/record'
import { PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Approvals({ params }: { params: Promise<{ group: string }> }) { const { group: g } = await requireGroup((await params).group), { data } = await (await db()).from('group_memberships').select('children(id, first_name)').eq('group_id', g.id).eq('status', 'active'); const rec = await Promise.all((data ?? []).flatMap(m => m.children ?? []).map(async k => (await loadRecord(k.id)).active.filter(a => a.status === 'ready').map(a => ({ ...a, who: k.first_name })))); return <><PageHead title="Achievement Approvals">Every requirement below is marked done. Your approval makes it permanent and makes a certificate.</PageHead><ProgressEdit list={rec.flat()} /></> }
