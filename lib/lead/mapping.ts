import type { LeadInfo } from '@/types/lead'
import type { Lead } from '@/types/models'
import { sanitizeLeadInfo } from './sanitize'

const LEAD_INFO_KEYS: (keyof LeadInfo)[] = [
  'intent',
  'city',
  'area',
  'budget_min',
  'budget_max',
  'budget_text',
  'rooms',
  'timeline',
  'property_type',
  'name',
  'phone',
  'email',
]

/** The customer-provided fields of a stored lead, in the shape the AI pipeline uses. */
export function leadRowToInfo(lead: Lead): LeadInfo {
  return sanitizeLeadInfo({
    intent: lead.intent,
    city: lead.city,
    area: lead.area,
    budget_min: lead.budget_min,
    budget_max: lead.budget_max,
    budget_text: lead.budget_text,
    rooms: lead.rooms,
    timeline: lead.timeline,
    property_type: lead.property_type,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
  })
}

export function leadInfoEquals(a: LeadInfo, b: LeadInfo): boolean {
  return LEAD_INFO_KEYS.every((key) => (a[key] ?? null) === (b[key] ?? null))
}
