import { headers } from 'next/headers'
import { ExternalLink } from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import { LANGUAGE_NAMES, toAssistantLanguage } from '@/lib/i18n/assistant'
import { CURRENCY_LABELS, TIME_ZONE_LABELS } from '@/lib/labels'
import {
  ASSISTANT_LANGUAGE_VALUES,
  CURRENCY_VALUES,
  TIME_ZONE_VALUES,
} from '@/lib/validation/schemas'
import { saveSettings } from './actions'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CopyButton } from '@/components/ui/copy-button'
import { FieldHint, Input, Label, Notice, Select, Textarea } from '@/components/ui/form'
import { SubmitButton } from '@/components/ui/submit-button'

const ERRORS: Record<string, string> = {
  invalid: 'تحقق من الحقول: اسم المكتب مطلوب وعناوين البريد يجب أن تكون صحيحة.',
  save: 'تعذر حفظ الإعدادات. حاول مرة أخرى.',
  forbidden: 'تعديل الإعدادات متاح للمالك أو المدير فقط.',
}

function appOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '')
  if (configured) return configured

  const requestHeaders = headers()
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? 'localhost:3000'
  const protocol = requestHeaders.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${protocol}://${host}`
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: { saved?: string; error?: string }
}) {
  const { supabase, company, canManage } = await requireCompany()

  const { data: settings } = await supabase
    .from('settings')
    .select('opening_hook, notification_email, assistant_language, ask_for_phone')
    .eq('company_id', company.id)
    .maybeSingle()

  const chatUrl = `${appOrigin()}/chat/${company.slug}`
  const language = toAssistantLanguage(settings?.assistant_language ?? company.default_language)
  const error = searchParams.error ? ERRORS[searchParams.error] ?? ERRORS.save : null
  const timeZones = TIME_ZONE_VALUES.includes(company.timezone as (typeof TIME_ZONE_VALUES)[number])
    ? TIME_ZONE_VALUES
    : [company.timezone, ...TIME_ZONE_VALUES]
  const currencies = CURRENCY_VALUES.includes(company.currency as (typeof CURRENCY_VALUES)[number])
    ? CURRENCY_VALUES
    : [company.currency, ...CURRENCY_VALUES]

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">الإعدادات</h1>

      {searchParams.saved && !error && <Notice>تم حفظ الإعدادات.</Notice>}
      {error && <Notice variant="error">{error}</Notice>}
      {!canManage && (
        <Notice variant="info">يمكنك الاطلاع على الإعدادات. التعديل متاح للمالك أو المدير فقط.</Notice>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">رابط المحادثة</CardTitle>
          <CardDescription>
            شارك هذا الرابط في واتساب، إنستغرام، الإعلانات أو كرمز QR. كل من يفتحه يتحدث مع مساعد مكتبك.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            <code dir="ltr" className="min-w-0 flex-1 truncate rounded-md border bg-muted px-3 py-2 text-sm">
              {chatUrl}
            </code>
            <CopyButton value={chatUrl} label="نسخ الرابط" />
            <a
              href={chatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              فتح
            </a>
          </div>
        </CardContent>
      </Card>

      <form action={saveSettings} className="space-y-6">
        <fieldset disabled={!canManage} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">بيانات المكتب</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="name">اسم المكتب</Label>
                <Input id="name" name="name" required minLength={2} maxLength={100} defaultValue={company.name} />
                <FieldHint>يظهر للعملاء أعلى صفحة المحادثة.</FieldHint>
              </div>
              <div>
                <Label htmlFor="contact_email">بريد المكتب</Label>
                <Input
                  id="contact_email"
                  name="contact_email"
                  type="email"
                  maxLength={254}
                  dir="ltr"
                  className="text-right"
                  defaultValue={company.contact_email ?? ''}
                />
              </div>
              <div>
                <Label htmlFor="phone">هاتف المكتب</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  maxLength={40}
                  dir="ltr"
                  className="text-right"
                  defaultValue={company.phone ?? ''}
                />
              </div>
              <div>
                <Label htmlFor="timezone">المنطقة الزمنية</Label>
                <Select id="timezone" name="timezone" defaultValue={company.timezone}>
                  {timeZones.map((zone) => (
                    <option key={zone} value={zone}>
                      {TIME_ZONE_LABELS[zone] ?? zone}
                    </option>
                  ))}
                </Select>
                <FieldHint>تُعرض بها التواريخ ومواعيد المعاينة.</FieldHint>
              </div>
              <div>
                <Label htmlFor="currency">العملة</Label>
                <Select id="currency" name="currency" defaultValue={company.currency}>
                  {currencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {CURRENCY_LABELS[currency] ?? currency}
                    </option>
                  ))}
                </Select>
                <FieldHint>تُستخدم لأسعار العقارات.</FieldHint>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">المساعد الذكي</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="sm:w-1/2">
                <Label htmlFor="assistant_language">لغة المساعد</Label>
                <Select id="assistant_language" name="assistant_language" defaultValue={language}>
                  {ASSISTANT_LANGUAGE_VALUES.map((value) => (
                    <option key={value} value={value}>
                      {LANGUAGE_NAMES[value]}
                    </option>
                  ))}
                </Select>
                <FieldHint>لغة صفحة المحادثة وأسئلة المساعد. إذا كتب العميل بلغة أخرى يرد المساعد بلغته.</FieldHint>
              </div>
              <div>
                <Label htmlFor="opening_hook">رسالة الترحيب</Label>
                <Textarea
                  id="opening_hook"
                  name="opening_hook"
                  maxLength={1000}
                  rows={5}
                  dir="auto"
                  defaultValue={settings?.opening_hook ?? ''}
                  placeholder="أهلاً بك 👋 هل تبحث عن شراء أم إيجار؟"
                />
                <FieldHint>أول رسالة يراها العميل. الأفضل أن تنتهي بسؤال واضح.</FieldHint>
              </div>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  name="ask_for_phone"
                  defaultChecked={settings?.ask_for_phone ?? true}
                  className="mt-1 h-4 w-4 rounded border-input"
                />
                <span>
                  <span className="font-medium">طلب رقم الهاتف من العميل</span>
                  <span className="block text-muted-foreground">
                    عند إيقافه لا يسأل المساعد عن الرقم، ويحفظه فقط إذا قدّمه العميل من نفسه.
                  </span>
                </span>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">الإشعارات</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="sm:w-1/2">
                <Label htmlFor="notification_email">بريد إشعارات العملاء</Label>
                <Input
                  id="notification_email"
                  name="notification_email"
                  type="email"
                  maxLength={254}
                  dir="ltr"
                  className="text-right"
                  defaultValue={settings?.notification_email ?? ''}
                />
              </div>
              <FieldHint>
                يصله بريد عند وصول عميل قدّم وسيلة تواصل أو صُنّف Hot. إذا تُرك فارغاً يُستخدم بريد المكتب.
              </FieldHint>
            </CardContent>
          </Card>

          {canManage && <SubmitButton>حفظ الإعدادات</SubmitButton>}
        </fieldset>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">الباقة</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-700">
          <p>
            الباقة الحالية: <span className="font-semibold">{company.subscription_plan}</span>
          </p>
          <p className="mt-1">
            الحد الشهري للعملاء المحتملين: <span className="font-semibold">{company.lead_limit}</span>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
