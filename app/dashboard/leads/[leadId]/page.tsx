import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { verifyCompanyAccess } from '@/lib/auth/company'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Phone, Mail, MapPin, TrendingUp, Calendar, MessageSquare } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'

export default async function LeadDetailPage({
  params,
}: {
  params: { leadId: string }
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const { data: lead } = await supabase
    .from('leads')
    .select('*')
    .eq('id', params.leadId)
    .single()

  if (!lead) {
    notFound()
  }

  const hasAccess = await verifyCompanyAccess(user.id, (lead as any).company_id)
  if (!hasAccess) {
    redirect('/dashboard')
  }

  const { data: scoreReasons } = await supabase
    .from('lead_score_reasons')
    .select('*')
    .eq('lead_id', params.leadId)
    .order('created_at', { ascending: true })

  const { data: conversation } = await supabase
    .from('conversations')
    .select('id')
    .eq('lead_id', params.leadId)
    .single()

  let messages: any[] = []
  if (conversation) {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', (conversation as any).id)
      .order('created_at', { ascending: true })
    messages = data || []
  }

  const leadData = lead as any
  const labelVariant = leadData.label === 'Hot' ? 'hot' : leadData.label === 'Warm' ? 'warm' : 'cold'
  const labelEmoji = leadData.label === 'Hot' ? '🔥' : leadData.label === 'Warm' ? '⚡' : '❄️'

  const intentText = {
    rent: 'إيجار',
    buy: 'شراء',
    sell: 'بيع',
    invest: 'استثمار',
    unknown: 'غير محدد',
  }[leadData.intent || 'unknown']

  async function updateStatus(formData: FormData) {
    'use server'
    const status = formData.get('status')
    
    const supabase = await createClient()
    await (supabase
      .from('leads') as any)
      .update({ status })
      .eq('id', params.leadId)
    
    redirect(`/dashboard/leads/${params.leadId}`)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 ml-2" />
              العودة للوحة التحكم
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl mb-2">
                      {leadData.name || 'عميل بدون اسم'}
                    </CardTitle>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={labelVariant} className="text-base">
                        {labelEmoji} {leadData.label} - {leadData.score}/100
                      </Badge>
                      <Badge variant="outline">{intentText}</Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {leadData.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-gray-500" />
                    <span className="font-medium" dir="ltr" style={{ textAlign: 'right' }}>
                      {leadData.phone}
                    </span>
                  </div>
                )}

                {leadData.email && (
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-gray-500" />
                    <span>{leadData.email}</span>
                  </div>
                )}

                {(leadData.city || leadData.area) && (
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-gray-500" />
                    <span>
                      {leadData.city}
                      {leadData.area && ` - ${leadData.area}`}
                    </span>
                  </div>
                )}

                {(leadData.budget_text || leadData.budget_min) && (
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-5 w-5 text-gray-500" />
                    <span>
                      {leadData.budget_text || `${leadData.budget_min}${leadData.budget_max ? ` - ${leadData.budget_max}` : ''}`}
                    </span>
                  </div>
                )}

                {leadData.rooms && (
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{leadData.rooms} غرف</span>
                  </div>
                )}

                {leadData.timeline && (
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-gray-500" />
                    <span>{leadData.timeline}</span>
                  </div>
                )}

                <div className="pt-4 border-t">
                  <p className="text-sm text-gray-500">
                    تم الإنشاء: {formatDate(leadData.created_at)}
                  </p>
                </div>
              </CardContent>
            </Card>

            {leadData.summary && (
              <Card>
                <CardHeader>
                  <CardTitle>الملخص</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="leading-relaxed">{leadData.summary}</p>
                </CardContent>
              </Card>
            )}

            {leadData.suggested_next_action && (
              <Card className="border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="text-green-800">الخطوة المقترحة</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-green-900 font-medium">{leadData.suggested_next_action}</p>
                </CardContent>
              </Card>
            )}

            {messages.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    المحادثة الكاملة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {messages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-lg ${
                          msg.role === 'user'
                            ? 'bg-white border'
                            : 'bg-primary/10'
                        }`}
                      >
                        <p className="text-sm font-semibold mb-1">
                          {msg.role === 'user' ? 'العميل' : 'المساعد'}
                        </p>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(msg.created_at)}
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
                <CardTitle>حالة العميل</CardTitle>
              </CardHeader>
              <CardContent>
                <form action={updateStatus}>
                  <select
                    name="status"
                    defaultValue={leadData.status}
                    className="w-full p-2 border rounded-md mb-3"
                    onChange={(e) => e.currentTarget.form?.requestSubmit()}
                  >
                    <option value="new">جديد</option>
                    <option value="contacted">تم التواصل</option>
                    <option value="viewing_scheduled">موعد معاينة</option>
                    <option value="closed">مغلق</option>
                    <option value="not_relevant">غير ملائم</option>
                  </select>
                </form>
              </CardContent>
            </Card>

            {scoreReasons && scoreReasons.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>أسباب التقييم</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {scoreReasons.map((reason: any) => (
                      <li key={reason.id} className="text-sm flex items-start gap-2">
                        <span className="text-primary">•</span>
                        <span>{reason.reason}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
