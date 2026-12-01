import { generateStructuredOutput } from '@/lib/ai/provider'
import { SCORING_PROMPT, SUMMARY_PROMPT } from '@/lib/ai/prompts'
import type { AIMessage } from '@/types/ai'
import type { LeadInfo, LeadLabel, LeadScore, LeadScoreDetail, LeadSummary } from '@/types/lead'

// The timeline is free text in the customer's own words (Arabic, Hebrew or English).
const URGENT_TIMELINE = [
  'فور', 'حالا', 'حالاً', 'عاجل', 'أسبوع', 'اسبوع', 'اليوم', 'بكرا', 'بكرة', 'غدا', 'غداً',
  'מייד', 'מיד', 'דחוף', 'שבוע', 'היום', 'מחר', 'עכשיו',
  'immediately', 'asap', 'urgent', 'week', 'today', 'tomorrow', 'right now',
]

const NEAR_TIMELINE = ['شهر', 'חודש', 'month']

function includesAny(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase()
  return keywords.some((keyword) => lower.includes(keyword))
}

export function labelForScore(score: number): LeadLabel {
  if (score >= 80) return 'Hot'
  if (score >= 50) return 'Warm'
  return 'Cold'
}

export async function scoreLeadWithAI(messages: AIMessage[], leadInfo: LeadInfo): Promise<LeadScore> {
  const scoringMessages: AIMessage[] = [
    {
      role: 'system',
      content: SCORING_PROMPT,
    },
    {
      role: 'user',
      content: `المعلومات المستخرجة:\n${JSON.stringify(leadInfo, null, 2)}\n\nالمحادثة:\n${messages
        .map((m) => `${m.role}: ${m.content}`)
        .join('\n')}`,
    },
  ]

  const raw = await generateStructuredOutput<Partial<LeadScore>>(scoringMessages, {})
  const score = Math.max(0, Math.min(100, Math.round(Number(raw?.score) || 0)))
  const reasons = Array.isArray(raw?.reasons) ? raw.reasons.filter((r) => typeof r === 'string').slice(0, 10) : []

  return { score, label: labelForScore(score), reasons }
}

/** Deterministic score: every point is traceable to a reason the agent can read. */
export function scoreLeadWithRules(leadInfo: LeadInfo): LeadScore {
  const details: LeadScoreDetail[] = []
  const add = (reason: string, weight: number) => details.push({ reason, weight })

  if (leadInfo.intent && leadInfo.intent !== 'unknown') {
    add('نية واضحة', 10)
  } else {
    add('نية غير واضحة', -10)
  }

  if (leadInfo.city) {
    add('حدد المدينة', 15)
  }

  if (leadInfo.area) {
    add('حدد المنطقة', 10)
  }

  if (leadInfo.budget_min || leadInfo.budget_max || leadInfo.budget_text) {
    add('حدد ميزانية', 20)
  } else {
    add('لم يحدد ميزانية', -10)
  }

  if (leadInfo.rooms) {
    add('حدد عدد الغرف', 10)
  }

  if (leadInfo.timeline) {
    if (includesAny(leadInfo.timeline, URGENT_TIMELINE)) {
      add('موعد دخول قريب', 15)
    } else if (includesAny(leadInfo.timeline, NEAR_TIMELINE)) {
      add('موعد دخول متوسط', 10)
    } else {
      add('موعد دخول بعيد', 5)
    }
  }

  if (leadInfo.phone) {
    add('قدم رقم هاتف', 15)
  } else {
    add('لم يقدم رقم هاتف', -15)
  }

  if (leadInfo.name) {
    add('قدم اسمه', 5)
  }

  const total = details.reduce((sum, detail) => sum + detail.weight, 0)
  const score = Math.max(0, Math.min(100, total))

  return {
    score,
    label: labelForScore(score),
    reasons: details.map((detail) => detail.reason),
    details,
  }
}

export async function summarizeLead(
  messages: AIMessage[],
  leadInfo: LeadInfo,
  score: LeadScore
): Promise<LeadSummary> {
  const summaryMessages: AIMessage[] = [
    {
      role: 'system',
      content: SUMMARY_PROMPT,
    },
    {
      role: 'user',
      content: `المعلومات:\n${JSON.stringify(leadInfo, null, 2)}\n\nالتقييم: ${score.label} (${score.score}/100)\n\nالمحادثة:\n${messages
        .slice(-10)
        .map((m) => `${m.role}: ${m.content}`)
        .join('\n')}`,
    },
  ]

  const raw = await generateStructuredOutput<Partial<LeadSummary>>(summaryMessages, {})

  return {
    summary: typeof raw?.summary === 'string' ? raw.summary.slice(0, 2000) : '',
    suggested_next_action:
      typeof raw?.suggested_next_action === 'string' ? raw.suggested_next_action.slice(0, 500) : '',
  }
}
