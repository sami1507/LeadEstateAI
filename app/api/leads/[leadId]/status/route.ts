import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyCompanyAccess } from '@/lib/auth/company'
import { leadIdSchema, leadStatusUpdateSchema, validateRequest } from '@/lib/validation/schemas'

export const dynamic = 'force-dynamic'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { leadId: string } }
) {
  try {
    const leadIdValidation = validateRequest(leadIdSchema, params.leadId)
    if (!leadIdValidation.success) {
      return NextResponse.json(
        { error: (leadIdValidation as { success: false; error: string }).error },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validation = validateRequest(leadStatusUpdateSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: (validation as { success: false; error: string }).error },
        { status: 400 }
      )
    }

    const { status } = validation.data as { status: string }

    const { data: lead } = await supabase
      .from('leads')
      .select('company_id')
      .eq('id', params.leadId)
      .single()

    if (!lead) {
      return NextResponse.json(
        { error: 'Lead not found' },
        { status: 404 }
      )
    }

    const hasAccess = await verifyCompanyAccess(user.id, (lead as any).company_id)
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    const { error } = await (supabase
      .from('leads') as any)
      .update({ status })
      .eq('id', params.leadId)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Status update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
