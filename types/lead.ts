export type LeadIntent = 'rent' | 'buy' | 'sell' | 'invest' | 'unknown'
export type LeadLabel = 'Hot' | 'Warm' | 'Cold'
export type LeadStatus = 'new' | 'contacted' | 'viewing_scheduled' | 'closed' | 'not_relevant'

export interface LeadInfo {
  intent?: LeadIntent
  city?: string
  area?: string
  budget_min?: number
  budget_max?: number
  budget_text?: string
  rooms?: string
  timeline?: string
  property_type?: string
  name?: string
  phone?: string
  email?: string
}

export interface LeadScoreDetail {
  reason: string
  weight: number
}

export interface LeadScore {
  score: number
  label: LeadLabel
  reasons: string[]
  /** Points behind each reason. Present for rule-based scores. */
  details?: LeadScoreDetail[]
}

export interface LeadSummary {
  summary: string
  suggested_next_action: string
}
