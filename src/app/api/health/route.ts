import { visitorDb } from '@/lib/supabase/server'
export const dynamic = 'force-dynamic'
/** For an uptime monitor: 200 when the site can reach its database, 503 when it cannot. Says nothing else. */
export async function GET() {
  const { error } = await visitorDb().from('levels').select('id').limit(1).abortSignal(AbortSignal.timeout(5000))
  return Response.json({ ok: !error }, { status: error ? 503 : 200, headers: { 'Cache-Control': 'no-store' } })
}
