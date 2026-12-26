import 'server-only'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!

/** Acts as the signed-in person. Row Level Security applies to every query. */
export async function db() {
  const jar = await cookies()
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      // Server Components cannot write cookies; the proxy refreshes sessions for them.
      setAll: list => { try { list.forEach(({ name, value, options }) => jar.set(name, value, options)) } catch {} },
    },
  })
}

/** Bypasses Row Level Security. Only for the Stripe webhook, checkout records and creating child logins. */
export function adminDb() {
  const secret = process.env.SUPABASE_SECRET_KEY
  if (!secret) throw new Error('SUPABASE_SECRET_KEY is not set')
  return createClient<Database>(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
}
/** Nobody signed in, nothing remembered. */
export const visitorDb = () => createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
