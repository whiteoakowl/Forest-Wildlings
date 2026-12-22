import { notFound } from 'next/navigation'
import { EventManage } from '@/components/manage'
import { PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Event({ params }: { params: Promise<{ id: string }> }) { await requirePerm('content.manage'); const { data: e } = await (await db()).from('events').select('*').eq('id', (await params).id).is('group_id', null).maybeSingle(); if (!e) notFound(); return <><PageHead title={e.title} /><EventManage e={e} /></> }
