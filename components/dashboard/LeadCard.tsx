import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Phone, MapPin, Calendar, TrendingUp } from 'lucide-react'
import { formatRelativeTime } from '@/lib/utils'
import type { Database } from '@/types/database'

type Lead = Database['public']['Tables']['leads']['Row']

interface LeadCardProps {
  lead: Lead
}

export function LeadCard({ lead }: LeadCardProps) {
  const labelVariant = lead.label === 'Hot' ? 'hot' : lead.label === 'Warm' ? 'warm' : 'cold'
  const labelEmoji = lead.label === 'Hot' ? '🔥' : lead.label === 'Warm' ? '⚡' : '❄️'

  const intentText = {
    rent: 'إيجار',
    buy: 'شراء',
    sell: 'بيع',
    invest: 'استثمار',
    unknown: 'غير محدد',
  }[lead.intent || 'unknown']

  return (
    <Link href={`/dashboard/leads/${lead.id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="font-semibold text-lg mb-1">
                {lead.name || 'عميل بدون اسم'}
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={labelVariant}>
                  {labelEmoji} {lead.label} - {lead.score}
                </Badge>
                <Badge variant="outline">{intentText}</Badge>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-sm text-gray-600">
            {lead.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <span className="font-medium" dir="ltr" style={{ textAlign: 'right' }}>
                  {lead.phone}
                </span>
              </div>
            )}

            {(lead.city || lead.area) && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span>
                  {lead.city}
                  {lead.area && ` - ${lead.area}`}
                </span>
              </div>
            )}

            {(lead.budget_text || lead.budget_min) && (
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <span>
                  {lead.budget_text || `${lead.budget_min}${lead.budget_max ? ` - ${lead.budget_max}` : ''}`}
                </span>
              </div>
            )}

            {lead.rooms && (
              <div className="flex items-center gap-2">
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
              <Calendar className="h-3 w-3" />
              <span>{formatRelativeTime(lead.created_at)}</span>
            </div>
            <Badge variant="outline" className="text-xs">
              {lead.status === 'new' && 'جديد'}
              {lead.status === 'contacted' && 'تم التواصل'}
              {lead.status === 'viewing_scheduled' && 'موعد معاينة'}
              {lead.status === 'closed' && 'مغلق'}
              {lead.status === 'not_relevant' && 'غير ملائم'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
