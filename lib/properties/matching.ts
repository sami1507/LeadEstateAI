import type { Lead, Property } from '@/types/models'

type LeadCriteria = Pick<Lead, 'intent' | 'city' | 'area' | 'budget_min' | 'budget_max' | 'rooms'>

/** Normalises place names so "الناصرة", "ناصرة" and "Nazareth " compare sensibly. */
export function normalizePlace(value: string | null | undefined): string {
  if (!value) return ''
  return value
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '') // Arabic diacritics and tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^ال/, '')
}

function firstNumber(value: string | null | undefined): number | null {
  if (!value) return null
  const match = /\d+(\.\d+)?/.exec(value)
  return match ? Number(match[0]) : null
}

function wantedListingType(intent: string | null): 'rent' | 'sale' | null {
  if (intent === 'rent') return 'rent'
  if (intent === 'buy' || intent === 'invest') return 'sale'
  return null
}

/**
 * Suggests available listings for a lead. A listing must be of the right kind
 * (rent/sale), in the same city when both are known, and within about 10% of
 * the lead's top budget. The rest (area, rooms) only affects the ranking.
 */
export function matchProperties(lead: LeadCriteria, properties: Property[], limit = 3): Property[] {
  const listingType = wantedListingType(lead.intent)
  if (!listingType) return []

  const leadCity = normalizePlace(lead.city)
  const leadArea = normalizePlace(lead.area)
  const leadRooms = firstNumber(lead.rooms)

  const scored: { property: Property; score: number }[] = []

  for (const property of properties) {
    if (property.status !== 'available' || property.listing_type !== listingType) continue

    let score = 0

    const propertyCity = normalizePlace(property.city)
    if (leadCity && propertyCity) {
      if (leadCity !== propertyCity) continue
      score += 3
    }

    if (leadArea && leadArea === normalizePlace(property.area)) {
      score += 2
    }

    if (property.price !== null && lead.budget_max) {
      if (property.price > lead.budget_max * 1.1) continue
      score += 2
    } else if (property.price !== null && lead.budget_min) {
      // Only a single figure was given; treat it as the target price.
      if (property.price > lead.budget_min * 1.1) continue
      score += 1
    }

    const propertyRooms = firstNumber(property.rooms)
    if (leadRooms !== null && propertyRooms !== null) {
      const difference = Math.abs(leadRooms - propertyRooms)
      if (difference === 0) score += 2
      else if (difference <= 1) score += 1
    }

    if (score > 0) {
      scored.push({ property, score })
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.property)
}
