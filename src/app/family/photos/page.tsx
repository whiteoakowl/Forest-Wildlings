import { Gallery } from '@/components/gallery'
import { PageHead } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Photos() { const me = await requireFamily(), { data } = await (await db()).from('group_memberships').select('groups(id, name), children!inner(family_id)').eq('status', 'active').eq('children.family_id', me.familyId); return <><PageHead title="Photos">Private to your group. Please do not repost pictures of other people’s children.</PageHead><Gallery canReport groups={(data ?? []).flatMap(m => m.groups ?? [])} /></> }
