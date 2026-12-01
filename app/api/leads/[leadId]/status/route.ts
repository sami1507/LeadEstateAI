import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { leadIdSchema, leadStatusUpdateSchema, validateRequest } from '@/lib/validation/schemas'

export const dynamic = 'force-dynamic'

export async function PATCH(request: NextRequest, { params }: { params: { leadId: string } }) {
  try {
    const leadIdValidation = validateRequest(leadIdSchema, params.leadId)
    if (!leadIdValidation.success) {
      return NextResponse.json({ error: leadIdValidation.error }, { status: 400 })
    }

    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const validation = validateRequest(leadStatusUpdateSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    // RLS limits the update to leads of the caller's own company, so a lead
    // of another company is indistinguishable from one that does not exist.
    const { data: updated, error } = await supabase
      .from('leads')
      .update({ status: validation.data.status })
      .eq('id', leadIdValidation.data)
      .select('id')
      .maybeSingle()

    if (error) throw error
    if (!updated) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Status update error:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
