import { PostManage } from '@/components/manage'
import { PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { postKinds } from '@/lib/format'
export default async function Posts() { await requirePerm('content.manage'); return <><PageHead title="Announcements">Every member sees these. You can also show them on the public website.</PageHead><PostManage kinds={Object.keys(postKinds)} /></> }
