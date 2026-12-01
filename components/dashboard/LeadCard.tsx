import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Phone, MapPin, Calendar, TrendingUp, BedDouble } from 'lucide-react'
import {
  LEAD_LABEL_EMOJI,
  LEAD_STATUS_LABELS,
  intentLabel,
  leadBudgetLabel,
  leadLabelVariant,
} from '@/lib/labels'
import { formatRelativeTime } from '@/lib/utils'
import type { Lead } from '@/types/models'

interface LeadCardProps {
  lead: Lead
  timeZone?: string
}

export function LeadCard({ lead, timeZone }: LeadCardProps) {
  const budget = leadBudgetLabel(lead)

  return (
    <Link href={`/dashboard/leads/${lead.id}`} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-1">{lead.name || 'عميل بدون اسم'}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={leadLabelVariant(lead.label)}>
                  {LEAD_LABEL_EMOJI[lead.label] ?? ''} {lead.label} - {lead.score}
                </Badge>
                <Badge variant="outline">{intentLabel(lead.intent)}</Badge>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-sm text-gray-600">
            {lead.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span className="font-medium" dir="ltr">
                  {lead.phone}
                </span>
              </div>
            )}

            {(lead.city || lead.area) && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>{[lead.city, lead.area].filter(Boolean).join(' - ')}</span>
              </div>
            )}

            {budget && (
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                <span>{budget}</span>
              </div>
            )}

            {lead.rooms && (
              <div className="flex items-center gap-2">
                <BedDouble className="h-4 w-4" aria-hidden="true" />
                <span className="font-medium">{lead.rooms} غرف</span>
              </div>
            )}
          </div>

          {lead.suggested_next_action && (
            <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded text-sm text-green-800">
              <span className="font-semibold">الخطوة المقترحة:</span> {lead.suggested_next_action}
            </div>
          )}

          <div className="flex items-center justify-between mt-3 pt-3 border-t text-xs text-gray-500">
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>{formatRelativeTime(lead.created_at, timeZone)}</span>
            </div>
            <Badge variant="outline" className="text-xs">
              {LEAD_STATUS_LABELS[lead.status] ?? lead.status}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
