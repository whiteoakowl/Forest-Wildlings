import { Circle } from '@/components/circle'
import { PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
export default async function P({ params }: { params: Promise<{ group: string }> }) { const { viewer, group } = await requireGroup((await params).group); return <><PageHead title="Group Communications">Children’s messages wait here until a leader approves them.</PageHead><Circle group={group} me={viewer} moderator /></> }
