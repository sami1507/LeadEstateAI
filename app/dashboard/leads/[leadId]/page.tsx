import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CalendarPlus,
  Home,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  StickyNote,
  TrendingUp,
} from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import {
  APPOINTMENT_STATUS_LABELS,
  LEAD_LABEL_EMOJI,
  LEAD_STATUS_LABELS,
  LISTING_TYPE_LABELS,
  TIME_ZONE_LABELS,
  intentLabel,
  leadBudgetLabel,
  leadLabelVariant,
} from '@/lib/labels'
import { matchProperties } from '@/lib/properties/matching'
import { formatAmount, formatDate } from '@/lib/utils'
import { leadIdSchema } from '@/lib/validation/schemas'
import { createAppointment, saveLeadNotes, updateAppointmentStatus, updateLeadStatus } from '../../actions'
import { StatusSelect } from '@/components/dashboard/StatusSelect'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input, Label, FieldHint, Notice, Textarea } from '@/components/ui/form'
import { SubmitButton } from '@/components/ui/submit-button'

const NOTICES: Record<string, { variant: 'success' | 'error'; text: string }> = {
  'saved:notes': { variant: 'success', text: 'تم حفظ الملاحظات.' },
  'saved:appointment': { variant: 'success', text: 'تم حجز موعد المعاينة.' },
  'error:notes': { variant: 'error', text: 'تعذر حفظ الملاحظات. حاول مرة أخرى.' },
  'error:appointment': { variant: 'error', text: 'تعذر حجز الموعد. تأكد من التاريخ والوقت وحاول مرة أخرى.' },
}

const actionLinkClasses =
  'inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default async function LeadDetailPage({
  params,
  searchParams,
}: {
  params: { leadId: string }
  searchParams: { saved?: string; error?: string }
}) {
  const { supabase, company } = await requireCompany()

  const leadId = leadIdSchema.safeParse(params.leadId)
  if (!leadId.success) {
    notFound()
  }

  // RLS already hides leads of other companies; the explicit filter keeps the
  // intent visible in the query itself.
  const { data: lead } = await supabase
    .from('leads')
    .select('*')
    .eq('id', leadId.data)
    .eq('company_id', company.id)
    .maybeSingle()

  if (!lead) {
    notFound()
  }

  const [reasonsResult, conversationResult, appointmentsResult, propertiesResult] = await Promise.all([
    supabase
      .from('lead_score_reasons')
      .select('id, reason, weight')
      .eq('lead_id', lead.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('conversations')
      .select('id')
      .eq('lead_id', lead.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('appointments')
      .select('*')
      .eq('lead_id', lead.id)
      .order('scheduled_at', { ascending: false }),
    supabase
      .from('properties')
      .select('*')
      .eq('company_id', company.id)
      .eq('status', 'available')
      .limit(200),
  ])

  const scoreReasons = reasonsResult.data ?? []
  const appointments = appointmentsResult.data ?? []
  const matches = matchProperties(lead, propertiesResult.data ?? [])

  const { data: messages } = conversationResult.data
    ? await supabase
        .from('messages')
        .select('id, role, content, created_at')
        .eq('conversation_id', conversationResult.data.id)
        .in('role', ['user', 'assistant'])
        .order('created_at', { ascending: true })
        .limit(500)
    : { data: [] }

  const budget = leadBudgetLabel(lead)
  const notice =
    NOTICES[`saved:${searchParams.saved}`] ?? NOTICES[`error:${searchParams.error}`] ?? null
  // wa.me needs the country code, so the shortcut is offered only for international numbers.
  const whatsappNumber = lead.phone?.startsWith('+') ? lead.phone.slice(1) : null

  return (
    <>
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        العودة إلى العملاء
      </Link>

      {notice && (
        <Notice variant={notice.variant} className="mb-6">
          {notice.text}
        </Notice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h1 className="text-2xl font-semibold leading-none tracking-tight mb-2">
                {lead.name || 'عميل بدون اسم'}
              </h1>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={leadLabelVariant(lead.label)} className="text-base">
                  {LEAD_LABEL_EMOJI[lead.label] ?? ''} {lead.label} - {lead.score}/100
                </Badge>
                <Badge variant="outline">{intentLabel(lead.intent)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {lead.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span className="font-medium" dir="ltr">
                    {lead.phone}
                  </span>
                </div>
              )}

              {lead.email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span dir="ltr">{lead.email}</span>
                </div>
              )}

              {(lead.city || lead.area) && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>{[lead.city, lead.area].filter(Boolean).join(' - ')}</span>
                </div>
              )}

              {budget && (
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>{budget}</span>
                </div>
              )}

              {lead.rooms && (
                <div className="flex items-center gap-3">
                  <BedDouble className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>{lead.rooms} غرف</span>
                </div>
              )}

              {lead.property_type && (
                <div className="flex items-center gap-3">
                  <Home className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>{lead.property_type}</span>
                </div>
              )}

              {lead.timeline && (
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-gray-500" aria-hidden="true" />
                  <span>{lead.timeline}</span>
                </div>
              )}

              {(lead.phone || lead.email) && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {lead.phone && (
                    <a href={`tel:${lead.phone}`} className={actionLinkClasses}>
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      اتصال
                    </a>
                  )}
                  {whatsappNumber && (
                    <a
                      href={`https://wa.me/${whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={actionLinkClasses}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      واتساب
                    </a>
                  )}
                  {lead.email && (
                    <a href={`mailto:${lead.email}`} className={actionLinkClasses}>
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      بريد إلكتروني
                    </a>
                  )}
                </div>
              )}

              <div className="pt-4 border-t">
                <p className="text-sm text-gray-500">تم الإنشاء: {formatDate(lead.created_at, company.timezone)}</p>
              </div>
            </CardContent>
          </Card>

          {lead.summary && (
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">الملخص</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="leading-relaxed">{lead.summary}</p>
              </CardContent>
            </Card>
          )}

          {lead.suggested_next_action && (
            <Card className="border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="text-xl text-green-800">الخطوة المقترحة</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-green-900 font-medium">{lead.suggested_next_action}</p>
              </CardContent>
            </Card>
          )}

          <Card id="notes" className="scroll-mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <StickyNote className="h-5 w-5" aria-hidden="true" />
                ملاحظات الفريق
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form action={saveLeadNotes} className="space-y-3">
                <input type="hidden" name="leadId" value={lead.id} />
                <Label htmlFor="notes-field" className="sr-only">
                  ملاحظات الفريق
                </Label>
                <Textarea
                  id="notes-field"
                  name="notes"
                  defaultValue={lead.notes ?? ''}
                  maxLength={4000}
                  placeholder="مثال: اتصلت به اليوم، يفضّل طابق أرضي، المتابعة يوم الأحد."
                />
                <FieldHint>الملاحظات داخلية ولا يراها العميل.</FieldHint>
                <SubmitButton size="sm">حفظ الملاحظات</SubmitButton>
              </form>
            </CardContent>
          </Card>

          <Card id="appointments" className="scroll-mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <CalendarPlus className="h-5 w-5" aria-hidden="true" />
                مواعيد المعاينة
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {appointments.length > 0 && (
                <ul className="space-y-3">
                  {appointments.map((appointment) => (
                    <li
                      key={appointment.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">
                          {appointment.scheduled_at
                            ? formatDate(appointment.scheduled_at, company.timezone)
                            : 'لم يحدد الوقت بعد'}
                        </p>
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
              )}

              {/* The key changes when a booking is added, which resets the fields. */}
              <form key={appointments.length} action={createAppointment} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="leadId" value={lead.id} />
                <div>
                  <Label htmlFor="scheduledAt">تاريخ ووقت المعاينة</Label>
                  <Input id="scheduledAt" name="scheduledAt" type="datetime-local" required dir="ltr" />
                  <FieldHint>حسب توقيت {TIME_ZONE_LABELS[company.timezone] ?? company.timezone}.</FieldHint>
                </div>
                <div>
                  <Label htmlFor="appointment-notes">ملاحظة (اختياري)</Label>
                  <Input
                    id="appointment-notes"
                    name="notes"
                    maxLength={1000}
                    placeholder="العنوان أو العقار المقصود"
                  />
                </div>
                <div className="sm:col-span-2">
                  <SubmitButton size="sm">حجز موعد</SubmitButton>
                </div>
              </form>
            </CardContent>
          </Card>

          {matches.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                  عقارات قد تناسبه
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {matches.map((property) => (
                    <li key={property.id} className="rounded-lg border p-3">
                      <Link
                        href={`/dashboard/properties/${property.id}`}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {property.title}
                      </Link>
                      <p className="mt-1 text-sm text-gray-600">
                        {[
                          LISTING_TYPE_LABELS[property.listing_type],
                          [property.city, property.area].filter(Boolean).join(' - '),
                          property.rooms ? `${property.rooms} غرف` : null,
                          property.price !== null ? formatAmount(property.price, company.currency) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </li>
                  ))}
                </ul>
                <FieldHint>اقتراحات من قائمة عقارات المكتب حسب المدينة والميزانية وعدد الغرف.</FieldHint>
              </CardContent>
            </Card>
          )}

          {messages && messages.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  المحادثة الكاملة
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`p-3 rounded-lg ${message.role === 'user' ? 'bg-white border' : 'bg-primary/10'}`}
                    >
                      <p className="text-sm font-semibold mb-1">
                        {message.role === 'user' ? 'العميل' : 'المساعد'}
                      </p>
                      <p className="whitespace-pre-wrap" dir="auto">
                        {message.content}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(message.created_at, company.timezone)}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">حالة العميل</CardTitle>
            </CardHeader>
            <CardContent>
              <StatusSelect
                id="lead-status"
                label="حالة العميل"
                value={lead.status}
                options={LEAD_STATUS_LABELS}
                action={updateLeadStatus.bind(null, lead.id)}
              />
            </CardContent>
          </Card>

          {scoreReasons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">أسباب التقييم</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {scoreReasons.map((reason) => (
                    <li key={reason.id} className="text-sm flex items-start justify-between gap-3">
                      <span>{reason.reason}</span>
                      {reason.weight !== null && (
                        <span
                          dir="ltr"
                          className={`shrink-0 font-semibold tabular-nums ${
                            reason.weight >= 0 ? 'text-green-700' : 'text-red-700'
                          }`}
                        >
                          {reason.weight > 0 ? `+${reason.weight}` : reason.weight}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
