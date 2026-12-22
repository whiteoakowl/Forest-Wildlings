import { Circle } from '@/components/circle'
import { Gallery } from '@/components/gallery'
import { Posts } from '@/components/posts'
import { Empty, PageHead } from '@/components/ui'
import { requireChild } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Group() { const me = await requireChild(), s = await db(), { data } = await s.from('group_memberships').select('groups(id, name)').eq('child_id', me.child.id).eq('status', 'active').maybeSingle(), g = data?.groups; if (!g) return <Empty>You are not in a group yet. Ask your family to find one.</Empty>; const { data: posts } = await s.from('posts').select('*, groups(name)').eq('group_id', g.id).order('created_at', { ascending: false }).limit(10); return <><PageHead title={g.name} /><div className="grid gap-10"><section><h2 className="mb-4">News</h2><Posts posts={posts ?? []} /></section><section><h2 className="mb-4">Group circle</h2><Circle group={g} me={me} /></section><section><h2 className="mb-4">Photos</h2><Gallery groups={[g]} /></section></div></> }
