// Arabic labels for the values stored in the database. One place, so the
// dashboard, filters and forms always agree.

export const INTENT_LABELS: Record<string, string> = {
  rent: 'إيجار',
  buy: 'شراء',
  sell: 'بيع',
  invest: 'استثمار',
  unknown: 'غير محدد',
}

export const LEAD_STATUS_LABELS: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  viewing_scheduled: 'موعد معاينة',
  closed: 'مغلق',
  not_relevant: 'غير ملائم',
}

export const LEAD_LABEL_EMOJI: Record<string, string> = {
  Hot: '🔥',
  Warm: '⚡',
  Cold: '❄️',
}

export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  requested: 'بانتظار التأكيد',
  confirmed: 'مؤكد',
  completed: 'تمت المعاينة',
  cancelled: 'ملغى',
}

export const PROPERTY_STATUS_LABELS: Record<string, string> = {
  available: 'متاح',
  reserved: 'محجوز',
  sold: 'تم البيع',
  rented: 'تم التأجير',
  archived: 'مؤرشف',
}

export const LISTING_TYPE_LABELS: Record<string, string> = {
  sale: 'للبيع',
  rent: 'للإيجار',
}

export const ROLE_LABELS: Record<string, string> = {
  owner: 'مالك',
  manager: 'مدير',
  agent: 'وكيل',
}

export const TIME_ZONE_LABELS: Record<string, string> = {
  'Asia/Jerusalem': 'القدس / حيفا',
  'Asia/Dubai': 'دبي / أبوظبي',
  'Asia/Bahrain': 'البحرين',
  'Asia/Riyadh': 'الرياض',
  'Asia/Qatar': 'الدوحة',
  'Asia/Kuwait': 'الكويت',
  'Asia/Amman': 'عمّان',
  'Africa/Cairo': 'القاهرة',
  'Europe/London': 'لندن',
  UTC: 'UTC',
}

export const CURRENCY_LABELS: Record<string, string> = {
  ILS: 'شيكل (ILS)',
  AED: 'درهم إماراتي (AED)',
  BHD: 'دينار بحريني (BHD)',
  SAR: 'ريال سعودي (SAR)',
  QAR: 'ريال قطري (QAR)',
  KWD: 'دينار كويتي (KWD)',
  JOD: 'دينار أردني (JOD)',
  EGP: 'جنيه مصري (EGP)',
  USD: 'دولار أمريكي (USD)',
  EUR: 'يورو (EUR)',
}

export function leadLabelVariant(label: string | null | undefined): 'hot' | 'warm' | 'cold' {
  if (label === 'Hot') return 'hot'
  if (label === 'Warm') return 'warm'
  return 'cold'
}

export function intentLabel(intent: string | null | undefined): string {
  return INTENT_LABELS[intent || 'unknown'] ?? INTENT_LABELS.unknown
}

export function leadBudgetLabel(lead: {
  budget_text: string | null
  budget_min: number | null
  budget_max: number | null
}): string {
  if (lead.budget_text) return lead.budget_text
  const amounts = [lead.budget_min, lead.budget_max].filter((value): value is number => Boolean(value))
  return amounts.map((value) => new Intl.NumberFormat('en-US').format(value)).join(' - ')
}
