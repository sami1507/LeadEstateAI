import { describe, expect, it } from 'vitest'
import {
  getClosingMessage,
  getMissingQuestion,
  getNextQuestion,
  hasLeadSignal,
  isLeadInfoComplete,
  mergeLeadInfo,
} from '@/lib/lead/extraction'
import { leadInfoEquals } from '@/lib/lead/mapping'
import { normalizePhone, sanitizeLeadInfo, toLatinDigits } from '@/lib/lead/sanitize'
import { labelForScore, scoreLeadWithRules } from '@/lib/lead/scoring'
import { ASSISTANT_STRINGS } from '@/lib/i18n/assistant'

describe('sanitizeLeadInfo', () => {
  it('keeps valid fields and drops empty or placeholder values', () => {
    expect(
      sanitizeLeadInfo({
        intent: 'rent',
        city: '  حيفا ',
        area: null,
        budget_min: 4000,
        budget_max: '5,000',
        budget_text: '',
        rooms: 3,
        timeline: 'null',
        name: 'unknown',
        phone: '050-987 6543',
        email: 'Ahmad@Example.com',
      })
    ).toEqual({
      intent: 'rent',
      city: 'حيفا',
      budget_min: 4000,
      budget_max: 5000,
      rooms: '3',
      phone: '0509876543',
      email: 'ahmad@example.com',
    })
  })

  it('treats an unknown or invented intent as missing', () => {
    expect(sanitizeLeadInfo({ intent: 'unknown' })).toEqual({})
    expect(sanitizeLeadInfo({ intent: 'browse' })).toEqual({})
  })

  it('ignores anything that is not a plain object', () => {
    expect(sanitizeLeadInfo(null)).toEqual({})
    expect(sanitizeLeadInfo('rent in Haifa')).toEqual({})
    expect(sanitizeLeadInfo([{ city: 'Haifa' }])).toEqual({})
  })

  it('drops unknown keys and wrong types', () => {
    expect(sanitizeLeadInfo({ city: { nested: true }, score: 100, company_id: 'x', name: ['a'] })).toEqual({})
  })

  it('orders a reversed budget range and rejects impossible amounts', () => {
    expect(sanitizeLeadInfo({ budget_min: 900000, budget_max: 700000 })).toEqual({
      budget_min: 700000,
      budget_max: 900000,
    })
    expect(sanitizeLeadInfo({ budget_min: -5, budget_max: 'a lot' })).toEqual({})
  })

  it('caps very long text', () => {
    const info = sanitizeLeadInfo({ city: 'x'.repeat(500) })
    expect(info.city).toHaveLength(120)
  })
})

describe('normalizePhone', () => {
  it('accepts local and international formats', () => {
    expect(normalizePhone('+972 50-123-4567')).toBe('+972501234567')
    expect(normalizePhone('(050) 1234567')).toBe('0501234567')
  })

  it('converts Arabic-Indic digits', () => {
    expect(toLatinDigits('٠٥٠١٢٣٤٥٦٧')).toBe('0501234567')
    expect(normalizePhone('٠٥٠-١٢٣٤٥٦٧')).toBe('0501234567')
  })

  it('rejects values that are not phone numbers', () => {
    expect(normalizePhone('12345')).toBeUndefined()
    expect(normalizePhone('call me maybe')).toBeUndefined()
    expect(normalizePhone('1234567890123456789')).toBeUndefined()
    expect(normalizePhone(null)).toBeUndefined()
  })
})

describe('mergeLeadInfo', () => {
  it('keeps what is already known when the new extraction misses it', () => {
    const merged = mergeLeadInfo({ intent: 'rent', city: 'حيفا', phone: '0501234567' }, { rooms: '3' })
    expect(merged).toEqual({ intent: 'rent', city: 'حيفا', phone: '0501234567', rooms: '3' })
  })

  it('does not let an "unknown" intent overwrite a known one', () => {
    expect(mergeLeadInfo({ intent: 'buy' }, { intent: 'unknown' }).intent).toBe('buy')
  })

  it('lets the customer correct an earlier answer', () => {
    expect(mergeLeadInfo({ city: 'حيفا' }, { city: 'الناصرة' }).city).toBe('الناصرة')
  })
})

describe('lead completeness and questions', () => {
  it('does not treat a greeting as a lead', () => {
    expect(hasLeadSignal({})).toBe(false)
    expect(hasLeadSignal({ name: 'Ahmad' })).toBe(false)
    expect(hasLeadSignal({ intent: 'rent' })).toBe(true)
    expect(hasLeadSignal({ phone: '0501234567' })).toBe(true)
  })

  it('needs a phone only when the office asks for one', () => {
    const info = { intent: 'rent' as const, city: 'حيفا' }
    expect(isLeadInfoComplete(info)).toBe(false)
    expect(isLeadInfoComplete(info, { askForPhone: false })).toBe(true)
    expect(isLeadInfoComplete({ ...info, phone: '0501234567' })).toBe(true)
  })

  it('asks the questions in order and adapts the wording to the intent', () => {
    expect(getMissingQuestion({})).toBe(ASSISTANT_STRINGS.ar.askIntent)
    expect(getMissingQuestion({ intent: 'rent' })).toBe(ASSISTANT_STRINGS.ar.askCity)
    expect(getMissingQuestion({ intent: 'rent', city: 'حيفا' })).toBe(ASSISTANT_STRINGS.ar.askBudgetRent)
    expect(getMissingQuestion({ intent: 'buy', city: 'حيفا' })).toBe(ASSISTANT_STRINGS.ar.askBudgetBuy)
    expect(getMissingQuestion({ intent: 'sell', city: 'حيفا' })).toBe(ASSISTANT_STRINGS.ar.askBudgetSell)
  })

  it('skips the phone question when the office turned it off', () => {
    const info = {
      intent: 'rent' as const,
      city: 'حيفا',
      budget_text: '4000',
      rooms: '3',
      timeline: 'خلال أسبوعين',
      name: 'أحمد',
    }
    expect(getMissingQuestion(info)).toBe(ASSISTANT_STRINGS.ar.askPhone)
    expect(getMissingQuestion(info, { askForPhone: false })).toBeNull()
  })

  it('uses the office language for fixed questions and the closing message', () => {
    expect(getMissingQuestion({}, { language: 'he' })).toBe(ASSISTANT_STRINGS.he.askIntent)
    expect(getMissingQuestion({}, { language: 'en' })).toBe('Are you looking to buy or rent?')
    expect(getClosingMessage('Alfa', 'en')).toContain('Alfa')
    expect(
      getNextQuestion(
        {
          intent: 'rent',
          city: 'Haifa',
          budget_min: 4000,
          rooms: '3',
          timeline: 'next week',
          name: 'Dana',
          phone: '0501234567',
        },
        'Alfa',
        { language: 'en' }
      )
    ).toBe(getClosingMessage('Alfa', 'en'))
  })
})

describe('scoreLeadWithRules', () => {
  it('scores a complete, urgent lead as Hot and explains every point', () => {
    const score = scoreLeadWithRules({
      intent: 'rent',
      city: 'حيفا',
      area: 'وادي النسناس',
      budget_min: 4000,
      budget_max: 5000,
      rooms: '3',
      timeline: 'خلال أسبوعين',
      name: 'أحمد',
      phone: '0509876543',
    })

    expect(score.score).toBe(100)
    expect(score.label).toBe('Hot')
    expect(score.details?.reduce((sum, detail) => sum + detail.weight, 0)).toBe(100)
    expect(score.reasons).toEqual(score.details?.map((detail) => detail.reason))
  })

  it('never goes below zero for an empty lead', () => {
    const score = scoreLeadWithRules({})
    expect(score.score).toBe(0)
    expect(score.label).toBe('Cold')
  })

  it('keeps a lead without a phone below Hot', () => {
    const score = scoreLeadWithRules({
      intent: 'buy',
      city: 'الناصرة',
      area: 'الحي الشرقي',
      budget_text: 'حوالي مليون',
      rooms: '4',
      timeline: 'فوراً',
      name: 'سارة',
    })
    expect(score.label).toBe('Warm')
  })

  it('reads urgency in Hebrew and English timelines too', () => {
    const base = { intent: 'rent' as const, city: 'Haifa', budget_min: 4000, phone: '0501234567' }
    const urgent = (timeline: string) =>
      scoreLeadWithRules({ ...base, timeline }).details?.find((d) => d.reason === 'موعد دخول قريب')?.weight

    expect(urgent('תוך שבוע')).toBe(15)
    expect(urgent('ASAP')).toBe(15)
    expect(urgent('someday')).toBeUndefined()
  })

  it('maps scores to labels at the documented thresholds', () => {
    expect(labelForScore(80)).toBe('Hot')
    expect(labelForScore(79)).toBe('Warm')
    expect(labelForScore(50)).toBe('Warm')
    expect(labelForScore(49)).toBe('Cold')
  })
})

describe('leadInfoEquals', () => {
  it('ignores missing versus undefined fields', () => {
    expect(leadInfoEquals({ city: 'حيفا' }, { city: 'حيفا', area: undefined })).toBe(true)
    expect(leadInfoEquals({ city: 'حيفا' }, { city: 'حيفا', rooms: '3' })).toBe(false)
  })
})
