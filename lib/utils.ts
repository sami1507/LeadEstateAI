import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const DEFAULT_TIME_ZONE = 'Asia/Jerusalem'

// Arabic month names, Gregorian calendar, 0-9 digits (phones and prices in
// the dashboard use the same digits).
const DATE_LOCALE = 'ar-u-ca-gregory-nu-latn'

function toDate(date: string | Date): Date {
  return typeof date === 'string' ? new Date(date) : date
}

function safeTimeZone(timeZone?: string | null): string {
  if (!timeZone) return DEFAULT_TIME_ZONE
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return timeZone
  } catch {
    return DEFAULT_TIME_ZONE
  }
}

/**
 * Formats a timestamp in the office's time zone. Server components run in UTC
 * on most hosts, so the zone is always passed explicitly.
 */
export function formatDate(date: string | Date, timeZone?: string | null): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone: safeTimeZone(timeZone),
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(toDate(date))
}

export function formatDay(date: string | Date, timeZone?: string | null): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone: safeTimeZone(timeZone),
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(toDate(date))
}

export function formatTime(date: string | Date, timeZone?: string | null): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, {
    timeZone: safeTimeZone(timeZone),
    hour: '2-digit',
    minute: '2-digit',
  }).format(toDate(date))
}

export function formatRelativeTime(date: string | Date, timeZone?: string | null): string {
  const d = toDate(date)
  const diffMs = Date.now() - d.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'الآن'
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`
  if (diffHours < 24) return `منذ ${diffHours} ساعة`
  if (diffDays < 7) return `منذ ${diffDays} يوم`

  return formatDate(d, timeZone)
}

/** Offset of a time zone from UTC at a given instant, in milliseconds. */
function timeZoneOffsetMs(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant)

  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))

  return asUtc - Math.floor(instant.getTime() / 1000) * 1000
}

/**
 * Reads the value of an <input type="datetime-local"> ("2026-12-01T16:30") as
 * wall-clock time in the given time zone and returns the matching instant.
 * Returns null when the value is not a valid date-time.
 */
export function zonedDateTimeToUtc(value: string, timeZone?: string | null): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
  if (!match) return null

  const [, year, month, day, hour, minute] = match.map(Number)
  const wallClock = Date.UTC(year, month - 1, day, hour, minute)
  if (Number.isNaN(wallClock)) return null

  // Reject values like month 13 or day 32, which Date.UTC silently rolls over.
  const check = new Date(wallClock)
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || check.getUTCHours() !== hour) {
    return null
  }

  const zone = safeTimeZone(timeZone)
  let instant = wallClock - timeZoneOffsetMs(new Date(wallClock), zone)
  // The offset may differ at the corrected instant (around DST changes).
  const corrected = wallClock - timeZoneOffsetMs(new Date(instant), zone)
  if (corrected !== instant) instant = corrected

  return new Date(instant)
}

/** First instant of the current month in the given time zone. */
export function startOfMonthUtc(now: Date, timeZone?: string | null): Date {
  const zone = safeTimeZone(timeZone)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value

  return zonedDateTimeToUtc(`${year}-${month}-01T00:00`, zone) ?? now
}

export function formatAmount(amount: number | null | undefined, currency?: string | null): string {
  if (amount === null || amount === undefined) return ''
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(amount)
  return currency ? `${formatted} ${currency}` : formatted
}

export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
}
