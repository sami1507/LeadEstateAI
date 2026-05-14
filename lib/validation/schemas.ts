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
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant', 'system']),
    content: z.string()
  })).optional().default([])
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
