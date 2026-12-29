import type { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!), base = process.env.NEXT_PUBLIC_SITE_URL
  const [b, l, own] = await Promise.all([s.from('badges').select('slug').eq('status', 'published'), s.from('levels').select('slug'), s.from('site_pages').select('path').eq('builtin', false).not('data', 'is', null)])
  return ['', ...(own.data ?? []).map(x => x.path), '/about', '/philosophy', '/pillars', '/levels', '/badges', '/traditions', '/forest-master', '/groups', '/start-a-group', '/pricing', '/app', '/faq', '/contact', '/privacy', ...(l.data ?? []).map(x => `/levels/${x.slug}`), ...(b.data ?? []).map(x => `/badges/${x.slug}`)].map(u => ({ url: `${base}${u}` }))
}
