import { generateStructuredOutput } from '@/lib/ai/provider'
import { SCORING_PROMPT, SUMMARY_PROMPT } from '@/lib/ai/prompts'
import type { AIMessage } from '@/types/ai'
import type { LeadInfo, LeadScore, LeadSummary } from '@/types/lead'

export async function scoreLeadWithAI(
  messages: AIMessage[],
  leadInfo: LeadInfo
): Promise<LeadScore> {
  const scoringMessages: AIMessage[] = [
    {
      role: 'system',
      content: SCORING_PROMPT,
    },
    {
      role: 'user',
      content: `المعلومات المستخرجة:\n${JSON.stringify(leadInfo, null, 2)}\n\nالمحادثة:\n${messages.map(m => `${m.role}: ${m.content}`).join('\n')}`,
    },
  ]

  const score = await generateStructuredOutput<LeadScore>(scoringMessages, {})
  return score
}

export function scoreLeadWithRules(leadInfo: LeadInfo): LeadScore {
  let score = 0
  const reasons: string[] = []

  if (leadInfo.intent && leadInfo.intent !== 'unknown') {
    score += 10
    reasons.push('نية واضحة')
  } else {
    score -= 10
    reasons.push('نية غير واضحة')
  }

  if (leadInfo.city) {
    score += 15
    reasons.push('حدد المدينة')
  }

  if (leadInfo.area) {
    score += 10
    reasons.push('حدد المنطقة')
  }

  if (leadInfo.budget_min || leadInfo.budget_text) {
    score += 20
    reasons.push('حدد ميزانية')
  } else {
    score -= 10
    reasons.push('لم يحدد ميزانية')
  }

  if (leadInfo.rooms) {
    score += 10
    reasons.push('حدد عدد الغرف')
  }

  if (leadInfo.timeline) {
    if (leadInfo.timeline.includes('فور') || leadInfo.timeline.includes('أسبوع') || leadInfo.timeline.includes('عاجل')) {
      score += 15
      reasons.push('موعد دخول قريب')
    } else if (leadInfo.timeline.includes('شهر')) {
      score += 10
      reasons.push('موعد دخول متوسط')
    } else {
      score += 5
      reasons.push('موعد دخول بعيد')
    }
  }

  if (leadInfo.phone) {
    score += 15
    reasons.push('قدم رقم هاتف')
  } else {
    score -= 15
    reasons.push('لم يقدم رقم هاتف')
  }

  if (leadInfo.name) {
    score += 5
    reasons.push('قدم اسمه')
  }

  score = Math.max(0, Math.min(100, score))

  let label: 'Hot' | 'Warm' | 'Cold'
  if (score >= 80) {
    label = 'Hot'
  } else if (score >= 50) {
    label = 'Warm'
  } else {
    label = 'Cold'
  }

  return { score, label, reasons }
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
      content: `المعلومات:\n${JSON.stringify(leadInfo, null, 2)}\n\nالتقييم: ${score.label} (${score.score}/100)\n\nالمحادثة:\n${messages.slice(-10).map(m => `${m.role}: ${m.content}`).join('\n')}`,
    },
  ]

  const summary = await generateStructuredOutput<LeadSummary>(summaryMessages, {})
  return summary
}
