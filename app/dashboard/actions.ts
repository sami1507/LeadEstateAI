'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireCompany } from '@/lib/auth/session'
import { zonedDateTimeToUtc } from '@/lib/utils'
import {
  appointmentCreateSchema,
  appointmentStatusSchema,
  leadIdSchema,
  leadNotesSchema,
  leadStatusSchema,
} from '@/lib/validation/schemas'

// Server Actions are public HTTP endpoints. Each one re-checks the session,
// validates its input, and writes through the user's own client so RLS keeps
// every change inside the caller's company.

export interface ActionResult {
  ok: boolean
  error?: string
}

export async function updateLeadStatus(leadId: string, status: string): Promise<ActionResult> {
  const { supabase } = await requireCompany()

  const id = leadIdSchema.safeParse(leadId)
  const parsedStatus = leadStatusSchema.safeParse(status)
  if (!id.success || !parsedStatus.success) {
    return { ok: false, error: 'قيمة غير صالحة' }
  }

  const { data, error } = await supabase
    .from('leads')
    .update({ status: parsedStatus.data })
    .eq('id', id.data)
    .select('id')
    .maybeSingle()

  if (error || !data) {
    return { ok: false, error: 'تعذر تحديث الحالة' }
  }

  revalidatePath('/dashboard')
  revalidatePath(`/dashboard/leads/${id.data}`)
  return { ok: true }
}

export async function saveLeadNotes(formData: FormData) {
  const { supabase } = await requireCompany()

  const parsed = leadNotesSchema.safeParse({
    leadId: formData.get('leadId'),
    notes: formData.get('notes') ?? '',
  })
  if (!parsed.success) {
    redirect('/dashboard')
  }

  const { leadId, notes } = parsed.data
  const { data, error } = await supabase
    .from('leads')
    .update({ notes })
    .eq('id', leadId)
    .select('id')
    .maybeSingle()

  revalidatePath(`/dashboard/leads/${leadId}`)
  redirect(`/dashboard/leads/${leadId}?${error || !data ? 'error=notes' : 'saved=notes'}#notes`)
}

export async function createAppointment(formData: FormData) {
  const { supabase, company } = await requireCompany()

  const parsed = appointmentCreateSchema.safeParse({
    leadId: formData.get('leadId'),
    scheduledAt: formData.get('scheduledAt') ?? '',
    notes: formData.get('notes') ?? '',
  })
  if (!parsed.success) {
    const leadId = leadIdSchema.safeParse(formData.get('leadId'))
    redirect(leadId.success ? `/dashboard/leads/${leadId.data}?error=appointment#appointments` : '/dashboard')
  }

  const { leadId, scheduledAt, notes } = parsed.data

  // The form sends wall-clock time; the office's time zone says which instant that is.
  const instant = zonedDateTimeToUtc(scheduledAt, company.timezone)
  if (!instant) {
    redirect(`/dashboard/leads/${leadId}?error=appointment#appointments`)
  }

  const { error } = await supabase.from('appointments').insert({
    company_id: company.id,
    lead_id: leadId,
    scheduled_at: instant.toISOString(),
    status: 'confirmed',
    notes,
  })

  if (error) {
    redirect(`/dashboard/leads/${leadId}?error=appointment#appointments`)
  }

  // A booked viewing moves an open lead forward; closed leads are left alone.
  await supabase
    .from('leads')
    .update({ status: 'viewing_scheduled' })
    .eq('id', leadId)
    .in('status', ['new', 'contacted'])

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/appointments')
  revalidatePath(`/dashboard/leads/${leadId}`)
  redirect(`/dashboard/leads/${leadId}?saved=appointment#appointments`)
}

export async function updateAppointmentStatus(appointmentId: string, status: string): Promise<ActionResult> {
  const { supabase } = await requireCompany()

  const parsed = appointmentStatusSchema.safeParse({ appointmentId, status })
  if (!parsed.success) {
    return { ok: false, error: 'قيمة غير صالحة' }
  }

  const { data, error } = await supabase
    .from('appointments')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.appointmentId)
    .select('id, lead_id')
    .maybeSingle()

  if (error || !data) {
    return { ok: false, error: 'تعذر تحديث الموعد' }
  }

  revalidatePath('/dashboard/appointments')
  revalidatePath(`/dashboard/leads/${data.lead_id}`)
  return { ok: true }
}
