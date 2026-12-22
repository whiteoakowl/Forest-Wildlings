import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { db } from '@/lib/supabase/server'
/** Lands people from confirmation and password emails, whichever link style the project uses. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, s = await db(), base = process.env.NEXT_PUBLIC_SITE_URL ?? req.nextUrl.origin
  const next = /^\/(?![\/\\])/.test(q.get('next') ?? '') ? q.get('next')! : '/family/start'
  const code = q.get('code'), hash = q.get('token_hash'), type = q.get('type') as EmailOtpType | null
  const res = code ? await s.auth.exchangeCodeForSession(code) : hash && type ? await s.auth.verifyOtp({ token_hash: hash, type }) : null
  return NextResponse.redirect(new URL(res && !res.error ? next : '/login?expired=1', base))
}
