import { notFound } from 'next/navigation'
import { EventInfo } from '@/components/event-view'
import { PageHead } from '@/components/ui'
import { requireChild } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Adventure({ params }: { params: Promise<{ id: string }> }) { const { child: c } = await requireChild(), { id } = await params, s = await db(), { data: e } = await s.from('events').select('*').eq('id', id).maybeSingle(); if (!e) notFound(); const { data: r } = await s.from('event_registrations').select('status').eq('event_id', id).eq('child_id', c.id).maybeSingle(); return <><PageHead title={e.title}>{r?.status === 'registered' ? 'You are going!' : 'Ask a grown-up in your family to sign you up.'}</PageHead><EventInfo e={e} /></> }
