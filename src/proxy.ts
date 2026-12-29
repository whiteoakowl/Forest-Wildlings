import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { authFetch } from '@/lib/supabase/auth-fetch'

const PRIVATE = /^\/(family|leader|journey|admin|cart|join|library|events|shop|leader-resources|award|notifications|two-step)(\/|$)/

// Refreshes the session cookie and sends signed-out visitors to sign in.
// This is a convenience only: pages, actions and the database each check access themselves.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    global: { fetch: authFetch(() => request.headers.get('x-nf-client-connection-ip')) },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: list => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims && PRIVATE.test(request.nextUrl.pathname)) {
    const to = new URL('/login', request.url)
    to.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search)
    return NextResponse.redirect(to)
  }
  return response
}
export const config = { matcher: ['/((?!_next/static|_next/image|api/stripe|api/health|favicon|icon|robots.txt|manifest.webmanifest|sw.js|offline.html|sitemap.xml|.*\\.(?:svg|png|jpg|webp)$).*)'] }
