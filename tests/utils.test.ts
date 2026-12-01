import { describe, expect, it } from 'vitest'
import { escapeHtml } from '@/lib/email/resend'
import { matchProperties, normalizePlace } from '@/lib/properties/matching'
import { formatAmount, formatDate, startOfMonthUtc, zonedDateTimeToUtc } from '@/lib/utils'
import type { Property } from '@/types/models'

describe('zonedDateTimeToUtc', () => {
  it('reads wall-clock time in the office time zone', () => {
    // Israel is UTC+2 in winter and UTC+3 in summer.
    expect(zonedDateTimeToUtc('2026-12-01T16:30', 'Asia/Jerusalem')?.toISOString()).toBe('2026-12-01T14:30:00.000Z')
    expect(zonedDateTimeToUtc('2026-07-01T16:30', 'Asia/Jerusalem')?.toISOString()).toBe('2026-07-01T13:30:00.000Z')
    expect(zonedDateTimeToUtc('2026-12-01T16:30', 'Asia/Dubai')?.toISOString()).toBe('2026-12-01T12:30:00.000Z')
    expect(zonedDateTimeToUtc('2026-12-01T16:30', 'UTC')?.toISOString()).toBe('2026-12-01T16:30:00.000Z')
  })

  it('round-trips with formatDate', () => {
    const instant = zonedDateTimeToUtc('2026-12-01T16:30', 'Asia/Jerusalem')!
    expect(formatDate(instant, 'Asia/Jerusalem')).toContain('04:30')
  })

  it('rejects values that are not a date-time', () => {
    expect(zonedDateTimeToUtc('', 'Asia/Jerusalem')).toBeNull()
    expect(zonedDateTimeToUtc('tomorrow', 'Asia/Jerusalem')).toBeNull()
    expect(zonedDateTimeToUtc('2026-13-40T10:00', 'Asia/Jerusalem')).toBeNull()
    expect(zonedDateTimeToUtc('2026-02-30T10:00', 'Asia/Jerusalem')).toBeNull()
  })

  it('falls back to the default zone for an unknown time zone', () => {
    expect(zonedDateTimeToUtc('2026-12-01T16:30', 'Mars/Olympus')?.toISOString()).toBe('2026-12-01T14:30:00.000Z')
  })
})

describe('startOfMonthUtc', () => {
  it('starts the month at local midnight, not UTC midnight', () => {
    const now = new Date('2026-12-15T10:00:00Z')
    expect(startOfMonthUtc(now, 'Asia/Jerusalem').toISOString()).toBe('2026-11-30T22:00:00.000Z')
    expect(startOfMonthUtc(now, 'UTC').toISOString()).toBe('2026-12-01T00:00:00.000Z')
  })

  it('uses the local month near a month boundary', () => {
    // 23:30 UTC on Nov 30 is already Dec 1 in Israel.
    const now = new Date('2026-11-30T23:30:00Z')
    expect(startOfMonthUtc(now, 'Asia/Jerusalem').toISOString()).toBe('2026-11-30T22:00:00.000Z')
  })
})

describe('formatting', () => {
  it('formats dates with Gregorian months and 0-9 digits', () => {
    const text = formatDate('2026-12-01T14:42:00Z', 'Asia/Jerusalem')
    expect(text).toContain('2026')
    expect(text).toContain('ديسمبر')
    expect(text).not.toMatch(/[٠-٩]/)
  })

  it('formats amounts with the office currency', () => {
    expect(formatAmount(950000, 'ILS')).toBe('950,000 ILS')
    expect(formatAmount(null, 'ILS')).toBe('')
  })

  it('escapes HTML in values that go into notification emails', () => {
    expect(escapeHtml('<a href="https://evil.example">اضغط هنا</a>')).toBe(
      '&lt;a href=&quot;https://evil.example&quot;&gt;اضغط هنا&lt;/a&gt;'
    )
    expect(escapeHtml(undefined)).toBe('')
  })
})

function property(overrides: Partial<Property>): Property {
  return {
    id: overrides.title ?? 'p',
    company_id: 'c',
    title: 'عقار',
    city: null,
    area: null,
    price: null,
    rooms: null,
    property_type: null,
    listing_type: 'rent',
    description: null,
    status: 'available',
    created_at: '2026-12-01T00:00:00Z',
    ...overrides,
  }
}

describe('matchProperties', () => {
  const lead = {
    intent: 'rent',
    city: 'حيفا',
    area: 'وادي النسناس',
    budget_min: 4000,
    budget_max: 5000,
    rooms: '3',
  }

  it('normalises Arabic place names', () => {
    expect(normalizePlace(' الناصرة ')).toBe(normalizePlace('ناصره'))
    expect(normalizePlace('Haifa ')).toBe('haifa')
  })

  it('suggests only available listings of the right kind, city and budget', () => {
    const matches = matchProperties(lead, [
      property({ title: 'best', city: 'حيفا', area: 'وادي النسناس', price: 4500, rooms: '3' }),
      property({ title: 'ok', city: 'حيفا', area: 'الكرمل', price: 5200, rooms: '3.5' }),
      property({ title: 'too expensive', city: 'حيفا', price: 9000, rooms: '3' }),
      property({ title: 'other city', city: 'الناصرة', price: 4500, rooms: '3' }),
      property({ title: 'for sale', city: 'حيفا', price: 4500, rooms: '3', listing_type: 'sale' }),
      property({ title: 'reserved', city: 'حيفا', price: 4500, rooms: '3', status: 'reserved' }),
    ])

    expect(matches.map((match) => match.title)).toEqual(['best', 'ok'])
  })

  it('suggests nothing for sellers or leads without a clear intent', () => {
    const listings = [property({ city: 'حيفا', price: 4500 })]
    expect(matchProperties({ ...lead, intent: 'sell' }, listings)).toEqual([])
    expect(matchProperties({ ...lead, intent: null }, listings)).toEqual([])
  })

  it('matches buyers and investors with listings for sale', () => {
    const listings = [property({ title: 'flat', city: 'الناصرة', price: 950000, listing_type: 'sale' })]
    const buyer = { intent: 'buy', city: 'ناصرة', area: null, budget_min: 800000, budget_max: 1000000, rooms: '4' }
    expect(matchProperties(buyer, listings).map((match) => match.title)).toEqual(['flat'])
    expect(matchProperties({ ...buyer, intent: 'invest' }, listings)).toHaveLength(1)
  })
})
