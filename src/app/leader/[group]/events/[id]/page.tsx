import { notFound } from 'next/navigation'
import { EventManage } from '@/components/manage'
import { PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Event({ params }: { params: Promise<{ group: string; id: string }> }) { const p = await params, { group: g } = await requireGroup(p.group), { data: e } = await (await db()).from('events').select('*').eq('id', p.id).eq('group_id', g.id).maybeSingle(); if (!e) notFound(); return <><PageHead title={e.title} /><EventManage e={e} group={g.id} /></> }
