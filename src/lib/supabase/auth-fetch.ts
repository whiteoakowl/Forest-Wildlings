import 'server-only'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, open = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
/**
 * Sign-in requests come from our servers, so Supabase would count every visitor as one. This passes on the visitor's own address,
 * which Supabase believes only with the secret key. It touches sign-in requests alone: data requests keep the public key and every access rule.
 */
export const authFetch = (visitor: () => Promise<string | null> | string | null): typeof fetch => async (input, init) => {
  const secret = process.env.SUPABASE_SECRET_KEY, to = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const ip = secret && to.startsWith(`${url}/auth/v1/`) ? await visitor() : null
  if (!ip || !secret) return fetch(input, init)
  const h = new Headers(init?.headers); h.set('apikey', secret); h.set('Sb-Forwarded-For', ip)
  if (h.get('authorization') === `Bearer ${open}`) h.set('authorization', `Bearer ${secret}`)
  return fetch(input, { ...init, headers: h })
}
