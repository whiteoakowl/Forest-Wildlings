import 'server-only'
import { createHmac } from 'node:crypto'
import { headers } from 'next/headers'
import { report } from '@/lib/report'
import { adminDb } from '@/lib/supabase/server'

export const SLOW_DOWN = 'Too many attempts. Please wait a while and try again.', NOT_HUMAN = 'We could not confirm that you are a person. Please try again.'
/** Netlify sets this header itself and overwrites anything a visitor sends. Elsewhere there is no address we can trust. */
export const visitor = async () => (await headers()).get('x-nf-client-connection-ip')
/** True while a person, address or account is within its limit. What is counted is hashed first. If counting fails, people are let through and we hear about it. */
export async function slot(what: string, who: string | null, max: number, minutes: number) {
  if (!who) return true
  const key = `${what}:${createHmac('sha256', process.env.SUPABASE_SECRET_KEY ?? '').update(who.toLowerCase()).digest('hex')}`
  const { data, error } = await adminDb().rpc('take_slot', { p_key: key, p_max: max, p_seconds: minutes * 60 })
  if (error) { await report('rate limit', error); return true }
  return data
}
export const token = (fd: FormData) => String(fd.get('cf-turnstile-response') ?? '') || undefined
/** Asks Cloudflare whether the hidden check was passed. Off only when no key is set, which a production build refuses. */
export async function human(fd: FormData) {
  const secret = process.env.TURNSTILE_SECRET_KEY, response = token(fd)
  if (!secret) return true
  if (!response) return false
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response }), signal: AbortSignal.timeout(8000) })
    return (await r.json()).success === true
  } catch (e) { await report('spam check', e); return false }
}
/** Marks of junk mail. It goes to a separate list that staff can still read. */
export const looksLikeSpam = (t: string) => (t.match(/https?:\/\/|www\.|\[url|<a\s/gi)?.length ?? 0) > 2 || /\b(viagra|cialis|casino|crypto\s?invest|backlinks?|seo (service|expert|agency)|guest post|payday loan)\b/i.test(t)
