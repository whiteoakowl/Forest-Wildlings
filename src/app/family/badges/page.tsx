import { BadgeList } from '@/components/badge-list'
import { PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
export default async function Badges({ searchParams }: { searchParams: Promise<Record<string, string>> }) { await requireAdult(); return <><PageHead title="Badges">Every badge a child can earn. Open one to see what it asks for and a lesson to try together.</PageHead><BadgeList f={await searchParams} path="/family/badges" /></> }
