import Link from 'next/link'
import { CalendarDays, Phone } from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import { APPOINTMENT_STATUS_LABELS, TIME_ZONE_LABELS } from '@/lib/labels'
import { formatDay, formatTime } from '@/lib/utils'
import { updateAppointmentStatus } from '../actions'
import { StatusSelect } from '@/components/dashboard/StatusSelect'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface AppointmentRow {
  id: string
  scheduled_at: string | null
  status: string
  notes: string | null
  leads: { id: string; name: string | null; phone: string | null; city: string | null } | null
}

function AppointmentList({ rows, timeZone }: { rows: AppointmentRow[]; timeZone: string }) {
  return (
    <ul className="divide-y">
      {rows.map((appointment) => (
        <li key={appointment.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
          <div className="min-w-0">
            <p className="font-medium">
              {appointment.scheduled_at ? (
                <>
                  {formatDay(appointment.scheduled_at, timeZone)}
                  <span className="mx-2 text-gray-400">·</span>
                  <span dir="ltr">{formatTime(appointment.scheduled_at, timeZone)}</span>
                </>
              ) : (
                'لم يحدد الوقت بعد'
              )}
            </p>
            {appointment.leads && (
              <p className="mt-1 text-sm">
                <Link
                  href={`/dashboard/leads/${appointment.leads.id}`}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {appointment.leads.name || 'عميل بدون اسم'}
                </Link>
                {appointment.leads.city && <span className="text-gray-600"> · {appointment.leads.city}</span>}
                {appointment.leads.phone && (
                  <a href={`tel:${appointment.leads.phone}`} className="mr-3 inline-flex items-center gap-1 text-gray-600 hover:text-gray-900">
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span dir="ltr">{appointment.leads.phone}</span>
                  </a>
                )}
              </p>
            )}
            {appointment.notes && (
              <p className="mt-1 text-sm text-gray-600 whitespace-pre-wrap">{appointment.notes}</p>
            )}
          </div>
          <StatusSelect
            id={`appointment-${appointment.id}`}
            label="حالة الموعد"
            value={appointment.status}
            options={APPOINTMENT_STATUS_LABELS}
            action={updateAppointmentStatus.bind(null, appointment.id)}
            className="w-44"
          />
        </li>
      ))}
    </ul>
  )
}

export default async function AppointmentsPage() {
  const { supabase, company } = await requireCompany()

  const { data, error } = await supabase
    .from('appointments')
    .select('id, scheduled_at, status, notes, leads(id, name, phone, city)')
    .eq('company_id', company.id)
    .order('scheduled_at', { ascending: true })
    .limit(300)

  const rows = (data ?? []) as AppointmentRow[]
  const now = Date.now()

  const isOpen = (row: AppointmentRow) => row.status === 'requested' || row.status === 'confirmed'
  const isUpcoming = (row: AppointmentRow) =>
    isOpen(row) && (!row.scheduled_at || new Date(row.scheduled_at).getTime() >= now)

  const upcoming = rows.filter(isUpcoming)
  // Open appointments whose time has passed still need an outcome from the agent.
  const needsOutcome = rows.filter((row) => isOpen(row) && !isUpcoming(row)).reverse()
  const finished = rows.filter((row) => !isOpen(row)).reverse()

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-bold">مواعيد المعاينة</h1>
        <p className="text-sm text-gray-600">
          الأوقات حسب توقيت {TIME_ZONE_LABELS[company.timezone] ?? company.timezone}
        </p>
      </div>

      {error && (
        <p className="mb-6 text-sm text-red-700" role="alert">
          تعذر تحميل المواعيد. حدّث الصفحة وحاول مرة أخرى.
        </p>
      )}

      {rows.length === 0 && !error ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <CalendarDays className="mx-auto mb-3 h-8 w-8" aria-hidden="true" />
            <p className="mb-1">لا توجد مواعيد بعد.</p>
            <p>
              افتح صفحة أي{' '}
              <Link href="/dashboard" className="text-primary underline-offset-4 hover:underline">
                عميل
              </Link>{' '}
              واحجز له موعد معاينة.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {needsOutcome.length > 0 && (
            <Card className="border-yellow-200">
              <CardHeader>
                <CardTitle className="text-xl">بانتظار تحديث النتيجة ({needsOutcome.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-2 text-sm text-gray-600">
                  مواعيد مضى وقتها. حدّث حالتها إلى «تمت المعاينة» أو «ملغى».
                </p>
                <AppointmentList rows={needsOutcome} timeZone={company.timezone} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">المواعيد القادمة ({upcoming.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {upcoming.length > 0 ? (
                <AppointmentList rows={upcoming} timeZone={company.timezone} />
              ) : (
                <p className="text-sm text-gray-500">لا توجد مواعيد قادمة.</p>
              )}
            </CardContent>
          </Card>

          {finished.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">مواعيد منتهية ({finished.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <AppointmentList rows={finished} timeZone={company.timezone} />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
