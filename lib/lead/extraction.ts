import { generateStructuredOutput } from '@/lib/ai/provider'
import { EXTRACTION_PROMPT } from '@/lib/ai/prompts'
import { ASSISTANT_STRINGS } from '@/lib/i18n/assistant'
import type { AIMessage } from '@/types/ai'
import type { LeadInfo } from '@/types/lead'
import type { AssistantLanguage } from '@/types/models'
import { sanitizeLeadInfo } from './sanitize'

export interface QuestionOptions {
  language?: AssistantLanguage
  askForPhone?: boolean
}

export async function extractLeadInfo(messages: AIMessage[]): Promise<LeadInfo> {
  const extractionMessages: AIMessage[] = [
    {
      role: 'system',
      content: EXTRACTION_PROMPT,
    },
    {
      role: 'user',
      content: `المحادثة:\n${messages.map((m) => `${m.role}: ${m.content}`).join('\n')}`,
    },
  ]

  const extracted = await generateStructuredOutput<unknown>(extractionMessages, {})
  return sanitizeLeadInfo(extracted)
}

function known<T>(value: T | null | undefined): T | undefined {
  if (value === null || value === undefined || value === '' || value === 'unknown') {
    return undefined
  }
  return value
}

/** New values win; anything the new extraction did not find keeps its old value. */
export function mergeLeadInfo(existing: LeadInfo, newInfo: LeadInfo): LeadInfo {
  const merged: LeadInfo = {
    intent: known(newInfo.intent) ?? known(existing.intent),
    city: known(newInfo.city) ?? known(existing.city),
    area: known(newInfo.area) ?? known(existing.area),
    budget_min: known(newInfo.budget_min) ?? known(existing.budget_min),
    budget_max: known(newInfo.budget_max) ?? known(existing.budget_max),
    budget_text: known(newInfo.budget_text) ?? known(existing.budget_text),
    rooms: known(newInfo.rooms) ?? known(existing.rooms),
    timeline: known(newInfo.timeline) ?? known(existing.timeline),
    property_type: known(newInfo.property_type) ?? known(existing.property_type),
    name: known(newInfo.name) ?? known(existing.name),
    phone: known(newInfo.phone) ?? known(existing.phone),
    email: known(newInfo.email) ?? known(existing.email),
  }

  return Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== undefined)) as LeadInfo
}

/** A lead is worth saving once it says something concrete about the request. */
export function hasLeadSignal(info: LeadInfo): boolean {
  return Boolean(known(info.intent) || info.city || info.phone || info.email)
}

/**
 * The key details are in, so the assistant can switch from free conversation
 * to the short list of fixed follow-up questions.
 */
export function isLeadInfoComplete(info: LeadInfo, options: QuestionOptions = {}): boolean {
  const askForPhone = options.askForPhone ?? true
  return Boolean(known(info.intent) && info.city && (info.phone || !askForPhone))
}

/** The next fixed question, or null when nothing is left to ask. */
export function getMissingQuestion(info: LeadInfo, options: QuestionOptions = {}): string | null {
  const strings = ASSISTANT_STRINGS[options.language ?? 'ar']
  const askForPhone = options.askForPhone ?? true
  const intent = known(info.intent)
  const isSelling = intent === 'sell'

  if (!intent) {
    return strings.askIntent
  }

  if (!info.city) {
    return isSelling ? strings.askCitySell : strings.askCity
  }

  if (!info.budget_text && !info.budget_min && !info.budget_max) {
    if (isSelling) return strings.askBudgetSell
    return intent === 'rent' ? strings.askBudgetRent : strings.askBudgetBuy
  }

  if (!info.rooms) {
    return isSelling ? strings.askRoomsSell : strings.askRooms
  }

  if (!info.timeline) {
    return isSelling ? strings.askTimelineSell : strings.askTimeline
  }

  if (!info.name) {
    return strings.askName
  }

  if (!info.phone && askForPhone) {
    return strings.askPhone
  }

  return null
}

export function getClosingMessage(companyName: string, language: AssistantLanguage = 'ar'): string {
  return ASSISTANT_STRINGS[language].done(companyName)
}

/** The next fixed question, or the closing message when everything is known. */
export function getNextQuestion(info: LeadInfo, companyName: string, options: QuestionOptions = {}): string {
  return getMissingQuestion(info, options) ?? getClosingMessage(companyName, options.language ?? 'ar')
}
