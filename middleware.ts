import type { NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  // Only routes that depend on the signed-in session. The landing page and the
  // public chat never touch auth cookies, so they skip the middleware.
  matcher: ['/dashboard/:path*', '/login', '/no-company', '/api/leads/:path*', '/api/auth/:path*'],
}
