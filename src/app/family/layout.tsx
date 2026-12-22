import { Shell, familyNav } from '@/components/shell'
import { requireAdult } from '@/lib/auth'
export const metadata = { title: 'Family portal', robots: { index: false } }
export default async function Layout({ children }: { children: React.ReactNode }) { return <Shell me={await requireAdult()} name="Family portal" nav={familyNav}>{children}</Shell> }
