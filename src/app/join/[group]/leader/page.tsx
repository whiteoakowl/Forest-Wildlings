import { notFound } from 'next/navigation'
import { applyAsLeader } from '@/app/actions/public'
import { Form } from '@/components/form'
import { familyNav, Shell } from '@/components/shell'
import { Area, Card, PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Help lead a group' }
export default async function Help({ params }: { params: Promise<{ group: string }> }) { const me = await requireAdult(), { group } = await params, { data: g } = await (await db()).from('group_directory').select('*').eq('id', group).maybeSingle(); if (!g) notFound(); return <Shell me={me} name="Family portal" nav={familyNav}><PageHead title={`Help lead ${g.name}`}>Every leader is screened before they can see any child’s information.</PageHead><Card className="max-w-2xl"><Form action={applyAsLeader} hidden={{ group }} submit="Send my offer"><Area label="Tell us about yourself" name="statement" hint="Experience with children or the outdoors, and why you would like to help." required minLength={30} rows={6} /></Form></Card></Shell> }
