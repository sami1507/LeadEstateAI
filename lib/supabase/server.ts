import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database'
import { createAdminClient } from './admin'
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from './env'
import { noStoreFetch } from './fetch'

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * It acts as the signed-in user, so every query goes through RLS.
 */
export async function createClient() {
  const cookieStore = cookies()

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    global: { fetch: noStoreFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot write cookies. The middleware refreshes
          // the session, so this is safe to ignore.
        }
      },
    },
  })
}

/**
 * Service-role client. Bypasses RLS: use it only in server code that has
 * already decided what the caller is allowed to do (e.g. the public chat API).
 */
export async function createServiceClient() {
  return createAdminClient()
}
