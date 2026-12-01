'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireCompany } from '@/lib/auth/session'
import { companySettingsSchema } from '@/lib/validation/schemas'

export async function saveSettings(formData: FormData) {
  const { supabase, company, canManage } = await requireCompany()

  if (!canManage) {
    redirect('/dashboard/settings?error=forbidden')
  }

  const parsed = companySettingsSchema.safeParse({
    name: formData.get('name') ?? '',
    contact_email: formData.get('contact_email') ?? '',
    phone: formData.get('phone') ?? '',
    timezone: formData.get('timezone'),
    currency: formData.get('currency'),
    opening_hook: formData.get('opening_hook') ?? '',
    notification_email: formData.get('notification_email') ?? '',
    assistant_language: formData.get('assistant_language'),
    ask_for_phone: formData.get('ask_for_phone') === 'on',
  })

  if (!parsed.success) {
    redirect('/dashboard/settings?error=invalid')
  }

  const values = parsed.data

  const { data: updatedCompany, error: companyError } = await supabase
    .from('companies')
    .update({
      name: values.name,
      contact_email: values.contact_email,
      phone: values.phone,
      timezone: values.timezone,
      currency: values.currency,
      default_language: values.assistant_language,
    })
    .eq('id', company.id)
    .select('id')
    .maybeSingle()

  if (companyError || !updatedCompany) {
    redirect('/dashboard/settings?error=save')
  }

  const { error: settingsError } = await supabase.from('settings').upsert(
    {
      company_id: company.id,
      opening_hook: values.opening_hook,
      notification_email: values.notification_email,
      assistant_language: values.assistant_language,
      ask_for_phone: values.ask_for_phone,
    },
    { onConflict: 'company_id' }
  )

  if (settingsError) {
    redirect('/dashboard/settings?error=save')
  }

  revalidatePath('/dashboard', 'layout')
  revalidatePath(`/chat/${company.slug}`)
  redirect('/dashboard/settings?saved=1')
}
