import type { LeadInfo, LeadIntent } from '@/types/lead'

const KNOWN_INTENTS: LeadIntent[] = ['rent', 'buy', 'sell', 'invest']

// Values the model sometimes returns instead of leaving a field empty.
const EMPTY_VALUES = new Set(['', 'null', 'undefined', 'none', 'n/a', 'unknown', 'غير محدد', 'غير معروف', 'לא ידוע'])

const MAX_TEXT_LENGTH = 120

/** Converts Arabic-Indic (٠-٩) and Persian (۰-۹) digits to 0-9. */
export function toLatinDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
}

function cleanText(value: unknown, maxLength = MAX_TEXT_LENGTH): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  if (typeof value !== 'string') {
    return undefined
  }
  const text = value.replace(/\s+/g, ' ').trim()
  if (EMPTY_VALUES.has(text.toLowerCase())) {
    return undefined
  }
  return text.slice(0, maxLength)
}

function cleanAmount(value: unknown): number | undefined {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(toLatinDigits(value).replace(/[,\s]/g, ''))
        : NaN

  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1e12) {
    return undefined
  }
  return parsed
}

/**
 * Keeps a phone number only if it looks like one: 7 to 15 digits, with an
 * optional leading "+". Returns digits (and the "+") without separators.
 */
export function normalizePhone(value: unknown): string | undefined {
  const text = cleanText(value, 40)
  if (!text) {
    return undefined
  }

  const latin = toLatinDigits(text)
  if (/[^\d+\-().\s]/.test(latin)) {
    return undefined
  }

  const hasPlus = latin.trim().startsWith('+')
  const digits = latin.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) {
    return undefined
  }
  return hasPlus ? `+${digits}` : digits
}

function cleanEmail(value: unknown): string | undefined {
  const text = cleanText(value, 254)
  if (!text || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    return undefined
  }
  return text.toLowerCase()
}

function cleanIntent(value: unknown): LeadIntent | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const intent = value.trim().toLowerCase() as LeadIntent
  return KNOWN_INTENTS.includes(intent) ? intent : undefined
}

/**
 * Turns whatever JSON the model returned into a LeadInfo that is safe to
 * store: unknown keys dropped, wrong types discarded, phone and email
 * validated. Fields that could not be confirmed are left undefined.
 */
export function sanitizeLeadInfo(raw: unknown): LeadInfo {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }
  const source = raw as Record<string, unknown>

  let budgetMin = cleanAmount(source.budget_min)
  let budgetMax = cleanAmount(source.budget_max)
  if (budgetMin !== undefined && budgetMax !== undefined && budgetMin > budgetMax) {
    ;[budgetMin, budgetMax] = [budgetMax, budgetMin]
  }

  const info: LeadInfo = {
    intent: cleanIntent(source.intent),
    city: cleanText(source.city),
    area: cleanText(source.area),
    budget_min: budgetMin,
    budget_max: budgetMax,
    budget_text: cleanText(source.budget_text),
    rooms: cleanText(source.rooms, 40),
    timeline: cleanText(source.timeline),
    property_type: cleanText(source.property_type, 60),
    name: cleanText(source.name, 80),
    phone: normalizePhone(source.phone),
    email: cleanEmail(source.email),
  }

  return Object.fromEntries(Object.entries(info).filter(([, value]) => value !== undefined)) as LeadInfo
}
