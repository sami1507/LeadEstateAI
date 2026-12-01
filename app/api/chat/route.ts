import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getCompanyBySlug } from '@/lib/auth/company'
import { generateChatCompletion } from '@/lib/ai/provider'
import { buildSystemPrompt } from '@/lib/ai/prompts'
import {
  extractLeadInfo,
  getClosingMessage,
  getMissingQuestion,
  getNextQuestion,
  hasLeadSignal,
  isLeadInfoComplete,
  mergeLeadInfo,
} from '@/lib/lead/extraction'
import { leadInfoEquals, leadRowToInfo } from '@/lib/lead/mapping'
import { scoreLeadWithRules, summarizeLead } from '@/lib/lead/scoring'
import { sendLeadNotification } from '@/lib/email/resend'
import { chatRequestSchema, validateRequest } from '@/lib/validation/schemas'
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit'
import type { AIMessage } from '@/types/ai'
import type { LeadInfo, LeadScore } from '@/types/lead'
import type { Json } from '@/types/database'
import type { Lead } from '@/types/models'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

// How many stored messages are sent to the model on each turn.
const HISTORY_LIMIT = 30

const SESSION_LIMIT = { maxRequests: 20, windowMs: 60 * 60 * 1000 }
const IP_LIMIT = { maxRequests: 60, windowMs: 60 * 60 * 1000 }

type AdminClient = ReturnType<typeof createAdminClient>

function tooManyRequests(limit: { limit: number; remaining: number; reset: number }) {
  return NextResponse.json(
    {
      error: 'Too many requests. Please try again later.',
      retryAfter: Math.max(1, Math.ceil((limit.reset - Date.now()) / 1000)),
    },
    {
      status: 429,
      headers: {
        'X-RateLimit-Limit': limit.limit.toString(),
        'X-RateLimit-Remaining': limit.remaining.toString(),
        'X-RateLimit-Reset': limit.reset.toString(),
      },
    }
  )
}

function leadColumns(info: LeadInfo, score: LeadScore) {
  return {
    name: info.name ?? null,
    phone: info.phone ?? null,
    email: info.email ?? null,
    intent: info.intent ?? null,
    city: info.city ?? null,
    area: info.area ?? null,
    budget_min: info.budget_min ?? null,
    budget_max: info.budget_max ?? null,
    budget_text: info.budget_text ?? null,
    rooms: info.rooms ?? null,
    timeline: info.timeline ?? null,
    property_type: info.property_type ?? null,
    score: score.score,
    label: score.label,
    raw_extracted_json: info as unknown as Json,
  }
}

async function replaceScoreReasons(supabase: AdminClient, companyId: string, leadId: string, score: LeadScore) {
  const rows = (score.details ?? score.reasons.map((reason) => ({ reason, weight: null }))).map((detail) => ({
    company_id: companyId,
    lead_id: leadId,
    reason: detail.reason,
    weight: detail.weight,
  }))

  const { error: deleteError } = await supabase.from('lead_score_reasons').delete().eq('lead_id', leadId)
  if (deleteError) throw deleteError

  if (rows.length > 0) {
    const { error: insertError } = await supabase.from('lead_score_reasons').insert(rows)
    if (insertError) throw insertError
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const validation = validateRequest(chatRequestSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const { companySlug, sessionId, message } = validation.data

    // The session id comes from the browser, so it is limited together with
    // the caller's IP: rotating session ids does not reset the budget.
    const sessionLimit = checkRateLimit(`${companySlug}:${sessionId}`, SESSION_LIMIT)
    if (!sessionLimit.success) {
      return tooManyRequests(sessionLimit)
    }
    const ipLimit = checkRateLimit(`${companySlug}:ip:${getClientIp(request)}`, IP_LIMIT)
    if (!ipLimit.success) {
      return tooManyRequests(ipLimit)
    }

    const company = await getCompanyBySlug(companySlug)
    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }

    const supabase = createAdminClient()
    const language = company.settings.assistant_language
    const askForPhone = company.settings.ask_for_phone
    const questionOptions = { language, askForPhone }

    // --- Conversation and history (always read from the database) -----------
    const { data: existingConversation, error: conversationError } = await supabase
      .from('conversations')
      .select('id, lead_id')
      .eq('company_id', company.id)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (conversationError) throw conversationError

    let conversation = existingConversation
    let history: AIMessage[] = []

    if (!conversation) {
      const { data: created, error } = await supabase
        .from('conversations')
        .insert({ company_id: company.id, session_id: sessionId })
        .select('id, lead_id')
        .single()

      if (error) throw error
      conversation = created

      // Store the greeting the visitor saw, so the transcript in the dashboard
      // and the context given to the model both start where the chat started.
      if (company.settings.opening_hook) {
        const { error: hookError } = await supabase.from('messages').insert({
          company_id: company.id,
          conversation_id: conversation.id,
          role: 'assistant',
          content: company.settings.opening_hook,
        })
        if (hookError) throw hookError
        history = [{ role: 'assistant', content: company.settings.opening_hook }]
      }
    } else {
      const { data: stored, error } = await supabase
        .from('messages')
        .select('role, content')
        .eq('conversation_id', conversation.id)
        .in('role', ['user', 'assistant'])
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT)

      if (error) throw error
      history = (stored ?? [])
        .reverse()
        .map((row) => ({ role: row.role === 'user' ? 'user' : 'assistant', content: row.content }))
    }

    const { error: userMessageError } = await supabase.from('messages').insert({
      company_id: company.id,
      conversation_id: conversation.id,
      role: 'user',
      content: message,
    })
    if (userMessageError) throw userMessageError

    const allMessages: AIMessage[] = [...history, { role: 'user', content: message }]

    // --- Extract what the customer has told us so far -----------------------
    let extractedInfo: LeadInfo = {}
    try {
      extractedInfo = await extractLeadInfo(allMessages)
    } catch (error) {
      // The reply below still goes out; the next message gets another chance.
      console.error('Lead extraction failed:', error instanceof Error ? error.message : error)
    }

    let existingLead: Lead | null = null
    if (conversation.lead_id) {
      const { data } = await supabase
        .from('leads')
        .select('*')
        .eq('id', conversation.lead_id)
        .eq('company_id', company.id)
        .maybeSingle()
      existingLead = data
    }

    const currentInfo = existingLead ? leadRowToInfo(existingLead) : {}
    const mergedInfo = mergeLeadInfo(currentInfo, extractedInfo)

    // --- Create or update the lead ------------------------------------------
    if (hasLeadSignal(mergedInfo)) {
      const score = scoreLeadWithRules(mergedInfo)
      const hasContact = Boolean(mergedInfo.phone || mergedInfo.email)
      const infoChanged = !existingLead || !leadInfoEquals(currentInfo, mergedInfo)

      let leadId: string
      let shouldNotify = false

      if (existingLead) {
        leadId = existingLead.id

        if (infoChanged) {
          const { error } = await supabase
            .from('leads')
            .update(leadColumns(mergedInfo, score))
            .eq('id', leadId)
          if (error) throw error
        }

        const hadContact = Boolean(existingLead.phone || existingLead.email)
        const becameHot = existingLead.label !== 'Hot' && score.label === 'Hot'
        shouldNotify = (!hadContact && hasContact) || becameHot
      } else {
        const { data: newLead, error } = await supabase
          .from('leads')
          .insert({ company_id: company.id, ...leadColumns(mergedInfo, score) })
          .select('id')
          .single()
        if (error) throw error
        leadId = newLead.id

        const { error: linkError } = await supabase
          .from('conversations')
          .update({ lead_id: leadId })
          .eq('id', conversation.id)
        if (linkError) throw linkError

        shouldNotify = hasContact || score.label === 'Hot'
      }

      // Follow-up work must never cost the customer their reply.
      try {
        if (infoChanged) {
          await replaceScoreReasons(supabase, company.id, leadId, score)
        }

        // Keep the summary current for every lead the team can act on.
        if (shouldNotify || (infoChanged && (hasContact || score.label === 'Hot'))) {
          const summary = await summarizeLead(allMessages, mergedInfo, score)

          if (summary.summary || summary.suggested_next_action) {
            await supabase
              .from('leads')
              .update({
                summary: summary.summary || null,
                suggested_next_action: summary.suggested_next_action || null,
              })
              .eq('id', leadId)
          }

          const notificationEmail = company.settings.notification_email || company.contact_email

          if (shouldNotify && notificationEmail) {
            const result = await sendLeadNotification({
              to: notificationEmail,
              companyName: company.name,
              leadInfo: mergedInfo,
              score,
              summary: summary.summary,
              suggestedAction: summary.suggested_next_action,
              leadId,
              dashboardUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            })

            await supabase.from('notification_logs').insert({
              company_id: company.id,
              lead_id: leadId,
              channel: 'email',
              recipient: notificationEmail,
              status: result.success ? 'sent' : 'failed',
              error_message: result.success ? null : String(result.error).slice(0, 500),
            })
          }
        }
      } catch (error) {
        console.error('Lead follow-up failed:', error instanceof Error ? error.message : error)
      }
    }

    // --- Reply ---------------------------------------------------------------
    const systemPrompt = buildSystemPrompt({ companyName: company.name, language, askForPhone })
    const knownInfo = `المعلومات المتوفرة حالياً: ${JSON.stringify(mergedInfo, null, 2)}`
    const recentMessages = allMessages.slice(-6)

    const closingMessage = getClosingMessage(company.name, language)
    const missingQuestion = getMissingQuestion(mergedInfo, questionOptions)
    const closingAlreadySent = history.some((m) => m.role === 'assistant' && m.content === closingMessage)

    let reply = ''

    if (isLeadInfoComplete(mergedInfo, questionOptions) && missingQuestion) {
      reply = missingQuestion
    } else if (isLeadInfoComplete(mergedInfo, questionOptions) && !closingAlreadySent) {
      reply = closingMessage
    } else {
      const messages: AIMessage[] = [
        { role: 'system', content: systemPrompt },
        { role: 'system', content: knownInfo },
      ]
      if (closingAlreadySent) {
        messages.push({
          role: 'system',
          content:
            'تم جمع كل المعلومات وإرسال الطلب للفريق. أجب باختصار عن ما يسأله العميل، وذكّره أن الفريق سيتواصل معه. لا تعد طرح الأسئلة.',
        })
      }
      messages.push(...recentMessages)

      reply = (await generateChatCompletion(messages)).trim()
      if (!reply) {
        reply = getNextQuestion(mergedInfo, company.name, questionOptions)
      }
    }

    const { error: replyError } = await supabase.from('messages').insert({
      company_id: company.id,
      conversation_id: conversation.id,
      role: 'assistant',
      content: reply,
    })
    if (replyError) {
      console.error('Failed to store assistant reply:', replyError.message)
    }

    return NextResponse.json({ reply })
  } catch (error) {
    // Message content is never logged: it holds names and phone numbers.
    console.error('Chat API error:', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
