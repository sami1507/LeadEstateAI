import { generateStructuredOutput } from '@/lib/ai/provider'
import { EXTRACTION_PROMPT } from '@/lib/ai/prompts'
import type { AIMessage } from '@/types/ai'
import type { LeadInfo } from '@/types/lead'

export async function extractLeadInfo(messages: AIMessage[]): Promise<LeadInfo> {
  const extractionMessages: AIMessage[] = [
    {
      role: 'system',
      content: EXTRACTION_PROMPT,
    },
    {
      role: 'user',
      content: `المحادثة:\n${messages.map(m => `${m.role}: ${m.content}`).join('\n')}`,
    },
  ]

  const extracted = await generateStructuredOutput<LeadInfo>(extractionMessages, {})
  return extracted
}

export function mergeLeadInfo(existing: LeadInfo, newInfo: LeadInfo): LeadInfo {
  return {
    intent: newInfo.intent || existing.intent,
    city: newInfo.city || existing.city,
    area: newInfo.area || existing.area,
    budget_min: newInfo.budget_min ?? existing.budget_min,
    budget_max: newInfo.budget_max ?? existing.budget_max,
    budget_text: newInfo.budget_text || existing.budget_text,
    rooms: newInfo.rooms || existing.rooms,
    timeline: newInfo.timeline || existing.timeline,
    property_type: newInfo.property_type || existing.property_type,
    name: newInfo.name || existing.name,
    phone: newInfo.phone || existing.phone,
    email: newInfo.email || existing.email,
  }
}

export function isLeadInfoComplete(info: LeadInfo): boolean {
  return !!(
    info.intent &&
    info.intent !== 'unknown' &&
    info.city &&
    info.phone
  )
}

export function getNextQuestion(info: LeadInfo, companyName: string): string {
  if (!info.intent || info.intent === 'unknown') {
    return 'هل تبحث عن شراء أم إيجار؟'
  }

  if (!info.city) {
    return 'في أي مدينة تبحث؟'
  }

  if (!info.budget_text && !info.budget_min) {
    const action = info.intent === 'rent' ? 'الإيجار' : 'الشراء'
    return `ما هي الميزانية المتاحة لديك ل${action}؟`
  }

  if (!info.rooms) {
    return 'كم عدد الغرف المطلوبة؟'
  }

  if (!info.timeline) {
    return 'متى تخطط للدخول أو البدء بالبحث الجدي؟'
  }

  if (!info.name) {
    return 'ممكن أعرف اسمك حتى نتواصل معك بشكل أفضل؟'
  }

  if (!info.phone) {
    return 'أخيراً، ممكن رقم هاتفك حتى يقدر الفريق يتواصل معك؟'
  }

  return `تمام! تم ترتيب طلبك وإرساله لفريق ${companyName}. سيتواصلون معك قريباً عند توفر خيار مناسب أو لتأكيد التفاصيل. شكراً لك! 🏡`
}
