import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { toAssistantLanguage } from '@/lib/i18n/assistant'
import { companySlugSchema } from '@/lib/validation/schemas'
import type { AssistantLanguage } from '@/types/models'

/** What the public chat is allowed to know about an office. */
export interface PublicCompany {
  id: string
  name: string
  slug: string
  logo_url: string | null
  contact_email: string | null
  timezone: string
  settings: {
    opening_hook: string | null
    notification_email: string | null
    assistant_language: AssistantLanguage
    ask_for_phone: boolean
  }
}

export async function getUserCompanies(userId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('company_members')
    .select('company_id, role, companies(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

export async function verifyCompanyAccess(userId: string, companyId: string): Promise<boolean> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('company_members')
    .select('id')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .maybeSingle()

  return !error && !!data
}

/**
 * Looks up an active office for the public chat. Visitors are anonymous and
 * RLS gives the anon role no access to any table, so this runs with the
 * service role on the server and returns only the fields the chat needs.
 * Returns null when the slug is unknown or the office is inactive.
 */
export async function getCompanyBySlug(slug: string): Promise<PublicCompany | null> {
  if (!companySlugSchema.safeParse(slug).success) {
    return null
  }

  const admin = createAdminClient()

  const { data: company, error } = await admin
    .from('companies')
    .select('id, name, slug, logo_url, contact_email, default_language, timezone')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle()

  if (error) throw error
  if (!company) return null

  const { data: settings, error: settingsError } = await admin
    .from('settings')
    .select('opening_hook, notification_email, assistant_language, ask_for_phone')
    .eq('company_id', company.id)
    .maybeSingle()

  if (settingsError) throw settingsError

  return {
    id: company.id,
    name: company.name,
    slug: company.slug,
    logo_url: company.logo_url,
    contact_email: company.contact_email,
    timezone: company.timezone,
    settings: {
      opening_hook: settings?.opening_hook ?? null,
      notification_email: settings?.notification_email ?? null,
      assistant_language: toAssistantLanguage(settings?.assistant_language ?? company.default_language),
      ask_for_phone: settings?.ask_for_phone ?? true,
    },
  }
}
