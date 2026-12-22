import { Certificates, History, loadRecord } from '@/components/record'
import { Card, PageHead } from '@/components/ui'
import { requireChild } from '@/lib/auth'
export default async function Achievements() { const { child: c } = await requireChild(), r = await loadRecord(c.id); return <><PageHead title="My Achievements" /><div className="grid gap-6"><Card title="My certificates"><Certificates r={r} /></Card><History r={r} /></div></> }
