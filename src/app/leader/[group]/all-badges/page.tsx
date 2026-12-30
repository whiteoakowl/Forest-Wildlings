import Link from 'next/link'
import { BadgeList } from '@/components/badge-list'
import { PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
export default async function Badges({ params, searchParams }: { params: Promise<{ group: string }>; searchParams: Promise<Record<string, string>> }) { const { group: g } = await requireGroup((await params).group); return <><PageHead title="Badges" action={<Link className="btn btn-line" href={`/leader/${g.id}/badges`}>Assign badges and record progress</Link>}>Every badge children can earn. Open one for its requirements and lesson.</PageHead><BadgeList f={await searchParams} path={`/leader/${g.id}/all-badges`} /></> }
