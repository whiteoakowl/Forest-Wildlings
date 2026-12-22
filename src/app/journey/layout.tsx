import { childNav, Shell } from '@/components/shell'
import { requireChild } from '@/lib/auth'
export const metadata = { title: 'My Wildling Journey', robots: { index: false } }
export default async function Layout({ children }: { children: React.ReactNode }) { const me = await requireChild(); return <Shell me={me} name="My journey" nav={childNav} big={(me.child.level_id ?? 9) <= 2}>{children}</Shell> }
