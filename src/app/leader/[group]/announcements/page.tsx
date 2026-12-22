import { PostManage } from '@/components/manage'
import { PageHead } from '@/components/ui'
import { requireGroup } from '@/lib/auth'
export default async function P({ params }: { params: Promise<{ group: string }> }) { const { group } = await requireGroup((await params).group); return <><PageHead title="Announcements">Families in the group see these straight away.</PageHead><PostManage group={group.id} kinds={['announcement', 'reminder', 'notice']} /></> }
