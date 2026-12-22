import { Posts } from '@/components/posts'
import { PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function News() { await requireAdult(); const { data } = await (await db()).from('posts').select('*, groups(name)').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(60); return <><PageHead title="Announcements" /><Posts posts={data ?? []} /></> }
