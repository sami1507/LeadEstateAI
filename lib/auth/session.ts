import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Company, MemberRole } from '@/types/models'

/**
 * The signed-in user and the office they work for. Cached per request, so the
 * layout, the page and any server action share one lookup.
 */
export const getSessionContext = cache(async () => {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const { data: membership, error } = await supabase
    .from('company_members')
    .select('role, companies(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  // A failed lookup is not the same as "no office": surface it instead of
  // sending a real member to the "no office linked" page. The usual cause is
  // a database that is missing the latest migration.
  if (error) {
    throw new Error(`Could not load the office membership: ${error.message}`)
  }

  const company = (membership?.companies ?? null) as Company | null
  const role = (membership?.role ?? null) as MemberRole | null

  return { supabase, user, company, role }
})

/**
 * For dashboard pages and actions: returns the session, or redirects to the
 * login page (signed out) or the "no office" page (signed in, not a member).
 */
export async function requireCompany() {
  const context = await getSessionContext()

  if (!context) {
    redirect('/login')
  }

  if (!context.company || !context.role) {
    redirect('/no-company')
  }

  return {
    supabase: context.supabase,
    user: context.user,
    company: context.company,
    role: context.role,
    /** Owners and managers can change office settings; agents cannot. */
    canManage: context.role === 'owner' || context.role === 'manager',
  }
}
