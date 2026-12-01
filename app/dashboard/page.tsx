import Link from 'next/link'
import { Search } from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import { LEAD_LABEL_EMOJI, LEAD_STATUS_LABELS } from '@/lib/labels'
import { startOfMonthUtc } from '@/lib/utils'
import { LeadStats } from '@/components/dashboard/LeadStats'
import { LeadCard } from '@/components/dashboard/LeadCard'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/form'

const PAGE_SIZE = 24
const LABELS = ['Hot', 'Warm', 'Cold'] as const

interface DashboardSearchParams {
  filter?: string
  status?: string
  q?: string
  page?: string
}

/** Makes free text safe to embed in a PostgREST `or` filter. */
function cleanSearchTerm(value: string | undefined): string {
  if (!value) return ''
  return value
    .replace(/[%*\\"(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

function buildHref(params: Record<string, string | undefined>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value)
  }
  const text = query.toString()
  return text ? `/dashboard?${text}` : '/dashboard'
}

export default async function DashboardPage({ searchParams }: { searchParams: DashboardSearchParams }) {
  const { supabase, company } = await requireCompany()

  const label = LABELS.find((value) => value === searchParams.filter)
  const status = searchParams.status && searchParams.status in LEAD_STATUS_LABELS ? searchParams.status : undefined
  const q = cleanSearchTerm(searchParams.q)
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1)
  const from = (page - 1) * PAGE_SIZE

  let query = supabase
    .from('leads')
    .select('*', { count: 'exact' })
    .eq('company_id', company.id)
    .order('created_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1)

  if (label) query = query.eq('label', label)
  if (status) query = query.eq('status', status)
  if (q) {
    // Phones are stored as digits, so "050-123" should still find "050123...".
    const digits = q.replace(/\D/g, '')
    const phoneTerm = digits.length >= 3 ? digits : q
    query = query.or(
      [
        `name.ilike."%${q}%"`,
        `city.ilike."%${q}%"`,
        `area.ilike."%${q}%"`,
        `email.ilike."%${q}%"`,
        `phone.ilike."%${phoneTerm}%"`,
      ].join(',')
    )
  }

  // The stat cards always describe the whole office, whatever the list is filtered to.
  const count = () =>
    supabase.from('leads').select('id', { count: 'exact', head: true }).eq('company_id', company.id)
  const monthStart = startOfMonthUtc(new Date(), company.timezone).toISOString()

  const [leadsResult, total, hot, warm, cold, fresh, thisMonth] = await Promise.all([
    query,
    count(),
    count().eq('label', 'Hot'),
    count().eq('label', 'Warm'),
    count().eq('label', 'Cold'),
    count().eq('status', 'new'),
    count().gte('created_at', monthStart),
  ])

  const leads = leadsResult.data ?? []
  const matching = leadsResult.count ?? leads.length
  const totalPages = Math.max(1, Math.ceil(matching / PAGE_SIZE))
  const hasFilters = Boolean(label || status || q)
  const filterParams = { filter: label, status, q: q || undefined }

  return (
    <>
      <LeadStats
        total={total.count ?? 0}
        hot={hot.count ?? 0}
        warm={warm.count ?? 0}
        cold={cold.count ?? 0}
        newLeads={fresh.count ?? 0}
        monthLeads={thisMonth.count ?? 0}
        leadLimit={company.lead_limit}
      />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">العملاء المحتملون</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            href={buildHref({ ...filterParams, filter: undefined })}
            aria-current={!label ? 'true' : undefined}
            className={buttonVariants({ variant: !label ? 'default' : 'outline', size: 'sm' })}
          >
            الكل
          </Link>
          {LABELS.map((value) => (
            <Link
              key={value}
              href={buildHref({ ...filterParams, filter: value })}
              aria-current={label === value ? 'true' : undefined}
              className={buttonVariants({ variant: label === value ? 'default' : 'outline', size: 'sm' })}
            >
              {LEAD_LABEL_EMOJI[value]} {value}
            </Link>
          ))}
        </div>
      </div>

      <form method="get" action="/dashboard" role="search" className="mt-4 flex flex-wrap items-end gap-3">
        {label && <input type="hidden" name="filter" value={label} />}
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q" className="sr-only">
            بحث في العملاء
          </label>
          <Input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={60}
            placeholder="ابحث بالاسم، الهاتف، المدينة أو المنطقة"
          />
        </div>
        <div className="w-44">
          <label htmlFor="status" className="sr-only">
            حالة العميل
          </label>
          <Select id="status" name="status" defaultValue={status ?? ''}>
            <option value="">كل الحالات</option>
            {Object.entries(LEAD_STATUS_LABELS).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="secondary">
          <Search className="h-4 w-4 ml-2" aria-hidden="true" />
          بحث
        </Button>
        {hasFilters && (
          <Link href="/dashboard" className="text-sm text-primary underline-offset-4 hover:underline py-2">
            مسح الفلاتر
          </Link>
        )}
      </form>

      {leadsResult.error && (
        <p className="mt-6 text-sm text-red-700" role="alert">
          تعذر تحميل العملاء. حدّث الصفحة وحاول مرة أخرى.
        </p>
      )}

      {hasFilters && !leadsResult.error && (
        <p className="mt-4 text-sm text-gray-600">عدد النتائج: {matching}</p>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {leads.length > 0 ? (
          leads.map((lead) => <LeadCard key={lead.id} lead={lead} timeZone={company.timezone} />)
        ) : hasFilters ? (
          <div className="col-span-full text-center py-12 text-gray-500">لا يوجد عملاء مطابقون لهذا البحث.</div>
        ) : (
          <div className="col-span-full text-center py-12 text-gray-500">
            <p className="mb-2">لا يوجد عملاء محتملون بعد.</p>
            <p>
              شارك{' '}
              <Link href="/dashboard/settings" className="text-primary underline-offset-4 hover:underline">
                رابط المحادثة
              </Link>{' '}
              مع عملائك ليبدأ المساعد بترتيب طلباتهم.
            </p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="صفحات النتائج" className="mt-8 flex items-center justify-center gap-4">
          {page > 1 ? (
            <Link
              href={buildHref({ ...filterParams, page: String(page - 1) })}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              السابق
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled>
              السابق
            </Button>
          )}
          <span className="text-sm text-gray-600">
            صفحة {Math.min(page, totalPages)} من {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={buildHref({ ...filterParams, page: String(page + 1) })}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              التالي
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled>
              التالي
            </Button>
          )}
        </nav>
      )}
    </>
  )
}
