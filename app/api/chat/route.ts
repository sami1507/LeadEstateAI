import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getCompanyBySlug } from '@/lib/auth/company'
import { generateChatCompletion } from '@/lib/ai/provider'
import { extractLeadInfo, mergeLeadInfo, isLeadInfoComplete, getNextQuestion } from '@/lib/lead/extraction'
import { scoreLeadWithRules, summarizeLead } from '@/lib/lead/scoring'
import { sendLeadNotification } from '@/lib/email/resend'
import { SYSTEM_PROMPT } from '@/lib/ai/prompts'
import { chatRequestSchema, validateRequest } from '@/lib/validation/schemas'
import { checkRateLimit } from '@/lib/security/rate-limit'
import type { AIMessage } from '@/types/ai'
import type { LeadInfo } from '@/types/lead'

export const dynamic = 'force-dynamic'

const SENSITIVE_PATTERNS = [
  /\d{10}/g, // Phone numbers (10 digits)
  /\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/g, // Formatted phone numbers
]

function sanitizeForLog(text: string): string {
  let sanitized = text
  for (const pattern of SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REDACTED]')
  }
  return sanitized
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const validation = validateRequest(chatRequestSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: (validation as { success: false; error: string }).error },
        { status: 400 }
      )
    }

    const { companySlug, sessionId, message, conversationHistory } = validation.data as {
      companySlug: string
      sessionId: string
      message: string
      conversationHistory: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
    }

    // Rate limiting
    const rateLimitKey = `${companySlug}:${sessionId}`
    const rateLimit = checkRateLimit(rateLimitKey)
    
    if (!rateLimit.success) {
      return NextResponse.json(
        { 
          error: 'Too many requests. Please try again later.',
          retryAfter: Math.ceil((rateLimit.reset - Date.now()) / 1000)
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimit.limit.toString(),
            'X-RateLimit-Remaining': rateLimit.remaining.toString(),
            'X-RateLimit-Reset': rateLimit.reset.toString()
          }
        }
      )
    }

    const company = await getCompanyBySlug(companySlug)
    if (!company) {
      return NextResponse.json(
        { error: 'Company not found' },
        { status: 404 }
      )
    }

    const supabase = await createServiceClient()

    let conversation = await supabase
      .from('conversations')
      .select('*')
      .eq('company_id', (company as any).id)
      .eq('session_id', sessionId)
      .single()

    if (!conversation.data) {
      const { data: newConversation, error } = await supabase
        .from('conversations')
        .insert({
          company_id: (company as any).id,
          session_id: sessionId,
        } as any)
        .select()
        .single()

      if (error) throw error
      conversation.data = newConversation
    }

    await supabase.from('messages').insert({
      company_id: (company as any).id,
      conversation_id: (conversation.data as any).id,
      role: 'user',
      content: message,
    } as any)

    const messages: AIMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory.map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: 'user', content: message },
    ]

    const allMessages = [
      ...conversationHistory.map((msg: any) => ({
        role: msg.role,
        content: msg.content,
      })),
      { role: 'user', content: message },
    ]

    const extractedInfo = await extractLeadInfo(allMessages)

    let existingLead: any = null
    if ((conversation.data as any).lead_id) {
      const { data } = await supabase
        .from('leads')
        .select('*')
        .eq('id', (conversation.data as any).lead_id)
        .single()
      existingLead = data
    }

    const currentLeadInfo: LeadInfo = existingLead
      ? {
          intent: existingLead.intent as any,
          city: existingLead.city,
          area: existingLead.area,
          budget_min: existingLead.budget_min ? Number(existingLead.budget_min) : undefined,
          budget_max: existingLead.budget_max ? Number(existingLead.budget_max) : undefined,
          budget_text: existingLead.budget_text,
          rooms: existingLead.rooms,
          timeline: existingLead.timeline,
          property_type: existingLead.property_type,
          name: existingLead.name,
          phone: existingLead.phone,
          email: existingLead.email,
        }
      : {}

    const mergedInfo = mergeLeadInfo(currentLeadInfo, extractedInfo)

    const shouldCreateOrUpdateLead = mergedInfo.phone || mergedInfo.city || mergedInfo.intent

    let leadId = (conversation.data as any).lead_id
    let shouldSendNotification = false

    if (shouldCreateOrUpdateLead) {
      const score = scoreLeadWithRules(mergedInfo)

      if (existingLead) {
        const wasPhoneMissing = !existingLead.phone
        const nowHasPhone = !!mergedInfo.phone

        await (supabase
          .from('leads') as any)
          .update({
            name: mergedInfo.name,
            phone: mergedInfo.phone,
            email: mergedInfo.email,
            intent: mergedInfo.intent,
            city: mergedInfo.city,
            area: mergedInfo.area,
            budget_min: mergedInfo.budget_min,
            budget_max: mergedInfo.budget_max,
            budget_text: mergedInfo.budget_text,
            rooms: mergedInfo.rooms,
            timeline: mergedInfo.timeline,
            property_type: mergedInfo.property_type,
            score: score.score,
            label: score.label,
            raw_extracted_json: mergedInfo,
          })
          .eq('id', existingLead.id)

        if (wasPhoneMissing && nowHasPhone) {
          shouldSendNotification = true
        }
      } else {
        const { data: newLead, error } = await (supabase
          .from('leads') as any)
          .insert({
            company_id: (company as any).id,
            name: mergedInfo.name,
            phone: mergedInfo.phone,
            email: mergedInfo.email,
            intent: mergedInfo.intent,
            city: mergedInfo.city,
            area: mergedInfo.area,
            budget_min: mergedInfo.budget_min,
            budget_max: mergedInfo.budget_max,
            budget_text: mergedInfo.budget_text,
            rooms: mergedInfo.rooms,
            timeline: mergedInfo.timeline,
            property_type: mergedInfo.property_type,
            score: score.score,
            label: score.label,
            raw_extracted_json: mergedInfo,
          })
          .select()
          .single()

        if (error) throw error
        leadId = (newLead as any).id

        await (supabase
          .from('conversations') as any)
          .update({ lead_id: leadId })
          .eq('id', (conversation.data as any).id)

        if (mergedInfo.phone || score.label === 'Hot') {
          shouldSendNotification = true
        }
      }

      if (shouldSendNotification && leadId) {
        try {
          const summary = await summarizeLead(allMessages, mergedInfo, score)

          await (supabase
            .from('leads') as any)
            .update({
              summary: summary.summary,
              suggested_next_action: summary.suggested_next_action,
            })
            .eq('id', leadId)

          await supabase
            .from('lead_score_reasons')
            .delete()
            .eq('lead_id', leadId)

          for (const reason of score.reasons) {
            await supabase.from('lead_score_reasons').insert({
              company_id: (company as any).id,
              lead_id: leadId,
              reason,
            } as any)
          }

          const notificationEmail =
            (company as any).settings?.[0]?.notification_email || (company as any).contact_email

          if (notificationEmail) {
            const result = await sendLeadNotification({
              to: notificationEmail,
              companyName: (company as any).name,
              leadInfo: mergedInfo,
              score,
              summary: summary.summary,
              suggestedAction: summary.suggested_next_action,
              leadId,
              dashboardUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            })

            await supabase.from('notification_logs').insert({
              company_id: (company as any).id,
              lead_id: leadId,
              channel: 'email',
              recipient: notificationEmail,
              status: result.success ? 'sent' : 'failed',
              error_message: result.success ? null : String(result.error),
            } as any)
          }
        } catch (error) {
          console.error('Failed to send notification:', error)
        }
      }
    }

    const isComplete = isLeadInfoComplete(mergedInfo)
    let reply: string

    if (isComplete) {
      reply = getNextQuestion(mergedInfo, (company as any).name)
    } else {
      const contextualMessages: AIMessage[] = [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'system',
          content: `المعلومات المتوفرة حالياً: ${JSON.stringify(mergedInfo, null, 2)}`,
        },
        ...allMessages.slice(-6),
      ]

      reply = await generateChatCompletion(contextualMessages)
    }

    await supabase.from('messages').insert({
      company_id: (company as any).id,
      conversation_id: (conversation.data as any).id,
      role: 'assistant',
      content: reply,
    } as any)

    return NextResponse.json({ reply })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
