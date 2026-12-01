import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL, isSupabaseConfigured } from './env'

/**
 * Refreshes the Supabase session cookie on every matched request and keeps
 * signed-out visitors away from the dashboard. Pages still check the user
 * themselves; this is the first gate, not the only one.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  if (!isSupabaseConfigured()) {
    return response
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        // Responses that carry auth cookies must never be cached by a CDN.
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  // Do not put code between createServerClient and getClaims: this call is
  // what validates the token and refreshes it when it is about to expire.
  const { data } = await supabase.auth.getClaims()
  const isSignedIn = Boolean(data?.claims)

  const { pathname } = request.nextUrl

  if (!isSignedIn && pathname.startsWith('/dashboard')) {
    return redirectWithCookies(request, response, '/login')
  }

  if (isSignedIn && pathname === '/login') {
    return redirectWithCookies(request, response, '/dashboard')
  }

  return response
}

function redirectWithCookies(request: NextRequest, source: NextResponse, pathname: string) {
  const url = request.nextUrl.clone()
  url.pathname = pathname
  url.search = ''

  const redirect = NextResponse.redirect(url)
  source.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  for (const header of ['cache-control', 'expires', 'pragma']) {
    const value = source.headers.get(header)
    if (value) redirect.headers.set(header, value)
  }
  return redirect
}
