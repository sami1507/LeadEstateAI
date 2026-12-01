'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { requireCompany } from '@/lib/auth/session'
import { propertySchema } from '@/lib/validation/schemas'

const propertyIdSchema = z.string().uuid()

function readProperty(formData: FormData) {
  return propertySchema.safeParse({
    title: formData.get('title') ?? '',
    listing_type: formData.get('listing_type'),
    property_type: formData.get('property_type') ?? '',
    city: formData.get('city') ?? '',
    area: formData.get('area') ?? '',
    rooms: formData.get('rooms') ?? '',
    price: formData.get('price') ?? '',
    status: formData.get('status'),
    description: formData.get('description') ?? '',
  })
}

export async function createProperty(formData: FormData) {
  const { supabase, company } = await requireCompany()

  const parsed = readProperty(formData)
  if (!parsed.success) {
    redirect('/dashboard/properties/new?error=invalid')
  }

  const { error } = await supabase.from('properties').insert({ company_id: company.id, ...parsed.data })
  if (error) {
    redirect('/dashboard/properties/new?error=save')
  }

  revalidatePath('/dashboard/properties')
  redirect('/dashboard/properties?saved=created')
}

export async function updateProperty(formData: FormData) {
  const { supabase } = await requireCompany()

  const id = propertyIdSchema.safeParse(formData.get('propertyId'))
  if (!id.success) {
    redirect('/dashboard/properties')
  }

  const parsed = readProperty(formData)
  if (!parsed.success) {
    redirect(`/dashboard/properties/${id.data}?error=invalid`)
  }

  const { data, error } = await supabase
    .from('properties')
    .update(parsed.data)
    .eq('id', id.data)
    .select('id')
    .maybeSingle()

  if (error || !data) {
    redirect(`/dashboard/properties/${id.data}?error=save`)
  }

  revalidatePath('/dashboard/properties')
  redirect('/dashboard/properties?saved=updated')
}

export async function deleteProperty(formData: FormData) {
  const { supabase } = await requireCompany()

  const id = propertyIdSchema.safeParse(formData.get('propertyId'))
  if (!id.success) {
    redirect('/dashboard/properties')
  }

  const { error } = await supabase.from('properties').delete().eq('id', id.data)
  if (error) {
    redirect(`/dashboard/properties/${id.data}?error=save`)
  }

  revalidatePath('/dashboard/properties')
  redirect('/dashboard/properties?saved=deleted')
}
