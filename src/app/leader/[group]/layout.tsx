import { leaderNav, Shell } from '@/components/shell'
import { requireGroup } from '@/lib/auth'
export const metadata = { title: 'Leader portal', robots: { index: false } }
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ group: string }> }) { const { viewer, group } = await requireGroup((await params).group); return <Shell me={viewer} name={group.name} nav={leaderNav(group.id)}>{children}</Shell> }
