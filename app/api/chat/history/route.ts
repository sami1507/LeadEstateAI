import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getCompanyBySlug } from '@/lib/auth/company'
import { chatHistoryRequestSchema, validateRequest } from '@/lib/validation/schemas'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const requestData = {
      companySlug: searchParams.get('companySlug'),
      sessionId: searchParams.get('sessionId')
    }

    const validation = validateRequest(chatHistoryRequestSchema, requestData)
    if (!validation.success) {
      return NextResponse.json(
        { error: (validation as { success: false; error: string }).error },
        { status: 400 }
      )
    }

    const { companySlug, sessionId } = validation.data as { companySlug: string; sessionId: string }

    const company = await getCompanyBySlug(companySlug)
    if (!company) {
      return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 }
      )
    }

    const supabase = await createServiceClient()

    const { data: conversation } = await supabase
      .from('conversations')
      .select('id')
      .eq('company_id', (company as any).id)
      .eq('session_id', sessionId)
      .single()

    if (!conversation) {
      return NextResponse.json({ messages: [] })
    }

    const { data: messages } = await supabase
      .from('messages')
      .select('role, content, created_at')
      .eq('conversation_id', (conversation as any).id)
      .order('created_at', { ascending: true })

    return NextResponse.json({
      messages: messages || [],
    })
  } catch (error) {
    console.error('History API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
