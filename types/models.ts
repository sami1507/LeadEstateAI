import type { Database } from './database'

type Tables = Database['public']['Tables']

export type Company = Tables['companies']['Row']
export type CompanyMember = Tables['company_members']['Row']
export type CompanySettings = Tables['settings']['Row']
export type Lead = Tables['leads']['Row']
export type Conversation = Tables['conversations']['Row']
export type Message = Tables['messages']['Row']
export type LeadScoreReason = Tables['lead_score_reasons']['Row']
export type Property = Tables['properties']['Row']
export type Appointment = Tables['appointments']['Row']

export type MemberRole = 'owner' | 'manager' | 'agent'
export type AssistantLanguage = 'ar' | 'he' | 'en'
export type AppointmentStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled'
export type PropertyStatus = 'available' | 'reserved' | 'sold' | 'rented' | 'archived'
export type ListingType = 'sale' | 'rent'
