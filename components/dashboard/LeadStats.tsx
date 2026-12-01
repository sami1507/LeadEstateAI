import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, Users, Flame, Zap, Snowflake } from 'lucide-react'

interface LeadStatsProps {
  total: number
  hot: number
  warm: number
  cold: number
  newLeads: number
  /** Leads created since the start of the current month. */
  monthLeads: number
  /** Monthly lead allowance of the office's plan. */
  leadLimit: number
}

export function LeadStats({ total, hot, warm, cold, newLeads, monthLeads, leadLimit }: LeadStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      <Card className="col-span-2 lg:col-span-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-sm font-medium">إجمالي العملاء</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="text-2xl font-bold">{total}</div>
          <p className="text-xs text-muted-foreground">
            {monthLeads} من {leadLimit} هذا الشهر
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-sm font-medium">عملاء Hot</CardTitle>
          <Flame className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="text-2xl font-bold text-red-600">{hot}</div>
          <p className="text-xs text-muted-foreground">يحتاجون تواصل فوري</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-sm font-medium">عملاء Warm</CardTitle>
          <Zap className="h-4 w-4 text-yellow-500" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="text-2xl font-bold text-yellow-600">{warm}</div>
          <p className="text-xs text-muted-foreground">مهتمون ويحتاجون متابعة</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-sm font-medium">عملاء Cold</CardTitle>
          <Snowflake className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="text-2xl font-bold text-blue-600">{cold}</div>
          <p className="text-xs text-muted-foreground">متابعة لاحقة</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
          <CardTitle className="text-sm font-medium">عملاء جدد</CardTitle>
          <TrendingUp className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <div className="text-2xl font-bold text-green-600">{newLeads}</div>
          <p className="text-xs text-muted-foreground">لم يتم التواصل بعد</p>
        </CardContent>
      </Card>
    </div>
  )
}
