import { z } from 'zod'

// Company slug validation
export const companySlugSchema = z.string()
  .min(2, 'Company slug must be at least 2 characters')
  .max(50, 'Company slug must be at most 50 characters')
  .regex(/^[a-z0-9-]+$/, 'Company slug must contain only lowercase letters, numbers, and hyphens')

// Session ID validation
export const sessionIdSchema = z.string()
  .min(10, 'Session ID must be at least 10 characters')
  .max(100, 'Session ID must be at most 100 characters')

// Message content validation
export const messageContentSchema = z.string()
  .min(1, 'Message cannot be empty')
  .max(1000, 'Message must be at most 1000 characters')
  .trim()

// Lead ID validation (UUID)
export const leadIdSchema = z.string().uuid('Invalid lead ID format')

// Lead status validation
export const leadStatusSchema = z.enum([
  'new',
  'contacted',
  'viewing_scheduled',
  'closed',
  'not_relevant'
], {
  errorMap: () => ({ message: 'Invalid lead status' })
})

// Chat request validation
export const chatRequestSchema = z.object({
  companySlug: companySlugSchema,
  sessionId: sessionIdSchema,
  message: messageContentSchema,
  // Sent by older clients. The server ignores it and reads the history from
  // the database, so a visitor cannot inject "system" or "assistant" turns.
  conversationHistory: z.array(z.unknown()).max(200).optional()
})

// Chat history request validation
export const chatHistoryRequestSchema = z.object({
  companySlug: companySlugSchema,
  sessionId: sessionIdSchema
})

// Lead status update validation
export const leadStatusUpdateSchema = z.object({
  status: leadStatusSchema
})

// Admin company creation validation
export const createCompanySchema = z.object({
  name: z.string().min(2, 'Company name must be at least 2 characters').max(100),
  slug: companySlugSchema,
  contact_email: z.string().email('Invalid email address').optional(),
  phone: z.string().optional(),
  default_language: z.enum(['ar', 'he', 'en']).default('ar')
})

// --- Dashboard forms ---------------------------------------------------------

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))

export const ASSISTANT_LANGUAGE_VALUES = ['ar', 'he', 'en'] as const

export const TIME_ZONE_VALUES = [
  'Asia/Jerusalem',
  'Asia/Dubai',
  'Asia/Bahrain',
  'Asia/Riyadh',
  'Asia/Qatar',
  'Asia/Kuwait',
  'Asia/Amman',
  'Africa/Cairo',
  'Europe/London',
  'UTC',
] as const

export const CURRENCY_VALUES = ['ILS', 'AED', 'BHD', 'SAR', 'QAR', 'KWD', 'JOD', 'EGP', 'USD', 'EUR'] as const

export const companySettingsSchema = z.object({
  name: z.string().trim().min(2, 'اسم المكتب قصير جداً').max(100),
  contact_email: optionalText(254).refine((value) => value === null || z.string().email().safeParse(value).success, {
    message: 'البريد الإلكتروني للمكتب غير صالح',
  }),
  phone: optionalText(40),
  timezone: z.enum(TIME_ZONE_VALUES),
  currency: z.enum(CURRENCY_VALUES),
  opening_hook: optionalText(1000),
  notification_email: optionalText(254).refine(
    (value) => value === null || z.string().email().safeParse(value).success,
    { message: 'بريد الإشعارات غير صالح' }
  ),
  assistant_language: z.enum(ASSISTANT_LANGUAGE_VALUES),
  ask_for_phone: z.boolean(),
})

export const leadNotesSchema = z.object({
  leadId: leadIdSchema,
  notes: optionalText(4000),
})

export const APPOINTMENT_STATUS_VALUES = ['requested', 'confirmed', 'completed', 'cancelled'] as const

export const appointmentCreateSchema = z.object({
  leadId: leadIdSchema,
  scheduledAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'اختر تاريخ ووقت المعاينة'),
  notes: optionalText(1000),
})

export const appointmentStatusSchema = z.object({
  appointmentId: z.string().uuid(),
  status: z.enum(APPOINTMENT_STATUS_VALUES),
})

export const PROPERTY_STATUS_VALUES = ['available', 'reserved', 'sold', 'rented', 'archived'] as const
export const LISTING_TYPE_VALUES = ['sale', 'rent'] as const

export const propertySchema = z.object({
  title: z.string().trim().min(2, 'عنوان العقار قصير جداً').max(150),
  listing_type: z.enum(LISTING_TYPE_VALUES),
  property_type: optionalText(60),
  city: optionalText(80),
  area: optionalText(80),
  rooms: optionalText(20),
  price: z
    .string()
    .trim()
    .transform((value) => (value === '' ? null : Number(value.replace(/[,\s]/g, ''))))
    .refine((value) => value === null || (Number.isFinite(value) && value >= 0 && value <= 1e12), {
      message: 'السعر يجب أن يكون رقماً',
    }),
  status: z.enum(PROPERTY_STATUS_VALUES),
  description: optionalText(2000),
})

// Helper function to validate and return errors
export function validateRequest<T>(
  schema: z.ZodSchema<T>, 
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data)
  
  if (result.success) {
    return { success: true, data: result.data }
  }
  
  const firstError = result.error.errors[0]
  return { 
    success: false, 
    error: firstError.message 
  }
}
