import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCompanyBySlug } from '@/lib/auth/company'
import { chatHistoryRequestSchema, validateRequest } from '@/lib/validation/schemas'

export const dynamic = 'force-dynamic'

const MAX_MESSAGES = 200

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const validation = validateRequest(chatHistoryRequestSchema, {
      companySlug: searchParams.get('companySlug'),
      sessionId: searchParams.get('sessionId'),
    })
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { companySlug, sessionId } = validation.data

    const company = await getCompanyBySlug(companySlug)
    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }

    const supabase = createAdminClient()

    const { data: conversation } = await supabase
      .from('conversations')
      .select('id')
      .eq('company_id', company.id)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (!conversation) {
      return NextResponse.json({ messages: [] })
    }

    const { data: messages, error } = await supabase
      .from('messages')
      .select('role, content, created_at')
      .eq('conversation_id', conversation.id)
      .in('role', ['user', 'assistant'])
      .order('created_at', { ascending: true })
      .limit(MAX_MESSAGES)

    if (error) throw error

    return NextResponse.json({ messages: messages ?? [] })
  } catch (error) {
    console.error('History API error:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
