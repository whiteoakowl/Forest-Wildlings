import Link from 'next/link'
import { BadgeCard } from '@/components/badge'
import { Earned, InProgress, loadRecord } from '@/components/record'
import { Card, PageHead } from '@/components/ui'
import { requireChild } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Badges() { const { child: c } = await requireChild(), [r, { data }] = await Promise.all([loadRecord(c.id), (await db()).from('badges').select('slug, name, motif, artwork_path, badge_categories(color)').eq('status', 'published').contains('level_ids', [c.level_id ?? 0]).order('name')]); return <><PageHead title="My Badges" action={<Link className="btn btn-line" href="/library?kind=badge_workbook">My badge workbook</Link>} /><div className="grid gap-6"><Card title="Earned"><Earned r={r} /></Card><Card title="Working on"><InProgress r={r} /></Card><Card title="Explore badges for your level"><p className="mb-4">See one you like? Ask your leader to assign it.</p><div className="grid-badges">{data?.map(b => <BadgeCard key={b.slug} b={b} />)}</div></Card></div></> }
