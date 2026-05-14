import { createClient } from '@/lib/supabase/server'

export async function getUserCompanies(userId: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('company_members')
    .select('company_id, role, companies(*)')
    .eq('user_id', userId)
  
  if (error) throw error
  return data as any
}

export async function verifyCompanyAccess(userId: string, companyId: string): Promise<boolean> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('company_members')
    .select('id')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .single()
  
  return !error && !!data
}

export async function getCompanyBySlug(slug: string) {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('companies')
    .select('*, settings(*)')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()
  
  if (error) throw error
  return data as any
}
