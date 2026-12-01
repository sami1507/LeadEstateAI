// Simple in-memory rate limiter for development
// Replace with Upstash Redis or similar in production

interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

// Clean up expired entries every 5 minutes. unref() keeps this timer from
// holding the process open (tests, scripts, serverless shutdown).
const cleanupTimer = setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key)
    }
  }
}, 5 * 60 * 1000)
cleanupTimer.unref?.()

/**
 * Best-effort caller IP, from the proxy headers set by the hosting platform.
 * Used only as a rate-limit key, never for authorization.
 */
export function getClientIp(request: { headers: Headers }): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}

export interface RateLimitConfig {
  maxRequests: number
  windowMs: number
}

export interface RateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
}

/**
 * Check if a request should be rate limited
 * @param identifier - Unique identifier (sessionId, IP, etc.)
 * @param config - Rate limit configuration
 * @returns Rate limit result
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = {
    maxRequests: 20, // 20 messages
    windowMs: 60 * 60 * 1000 // per hour
  }
): RateLimitResult {
  const now = Date.now()
  const key = `ratelimit:${identifier}`
  
  let entry = rateLimitStore.get(key)
  
  // Create new entry if doesn't exist or expired
  if (!entry || entry.resetAt < now) {
    entry = {
      count: 0,
      resetAt: now + config.windowMs
    }
    rateLimitStore.set(key, entry)
  }
  
  // Increment count
  entry.count++
  
  const remaining = Math.max(0, config.maxRequests - entry.count)
  const success = entry.count <= config.maxRequests
  
  return {
    success,
    limit: config.maxRequests,
    remaining,
    reset: entry.resetAt
  }
}

/**
 * Get rate limit info without incrementing
 */
export function getRateLimitInfo(
  identifier: string,
  config: RateLimitConfig = {
    maxRequests: 20,
    windowMs: 60 * 60 * 1000
  }
): RateLimitResult {
  const now = Date.now()
  const key = `ratelimit:${identifier}`
  const entry = rateLimitStore.get(key)
  
  if (!entry || entry.resetAt < now) {
    return {
      success: true,
      limit: config.maxRequests,
      remaining: config.maxRequests,
      reset: now + config.windowMs
    }
  }
  
  const remaining = Math.max(0, config.maxRequests - entry.count)
  
  return {
    success: entry.count < config.maxRequests,
    limit: config.maxRequests,
    remaining,
    reset: entry.resetAt
  }
}

/**
 * Reset rate limit for an identifier
 */
export function resetRateLimit(identifier: string): void {
  const key = `ratelimit:${identifier}`
  rateLimitStore.delete(key)
}

// Export for production replacement
export type RateLimiter = typeof checkRateLimit
