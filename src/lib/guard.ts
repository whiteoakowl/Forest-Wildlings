import 'server-only'
import { createHmac } from 'node:crypto'
import { report } from '@/lib/report'
import { adminDb } from '@/lib/supabase/server'
export { visitor } from '@/lib/supabase/server'

export const SLOW_DOWN = 'Too many attempts. Please wait a while and try again.'
/** True while a person, address or account is within its limit. What is counted is hashed first. If counting fails, people are let through and we hear about it. */
export async function slot(what: string, who: string | null, max: number, minutes: number) {
  if (!who) return true
  const key = `${what}:${createHmac('sha256', process.env.SUPABASE_SECRET_KEY ?? '').update(who.toLowerCase()).digest('hex')}`
  const { data, error } = await adminDb().rpc('take_slot', { p_key: key, p_max: max, p_seconds: minutes * 60 })
  if (error) { await report('rate limit', error); return true }
  return data
}
/** Marks of junk mail. It goes to a separate list that staff can still read. */
export const looksLikeSpam = (t: string) => (t.match(/https?:\/\/|www\.|\[url|<a\s/gi)?.length ?? 0) > 2 || /\b(viagra|cialis|casino|crypto\s?invest|backlinks?|seo (service|expert|agency)|guest post|payday loan)\b/i.test(t)
