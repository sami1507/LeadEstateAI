import Link from 'next/link'
import { Building2, Plus } from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import { LISTING_TYPE_LABELS, PROPERTY_STATUS_LABELS } from '@/lib/labels'
import { formatAmount } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Notice } from '@/components/ui/form'

const NOTICES: Record<string, string> = {
  created: 'تمت إضافة العقار.',
  updated: 'تم حفظ التعديلات.',
  deleted: 'تم حذف العقار.',
}

export default async function PropertiesPage({ searchParams }: { searchParams: { saved?: string } }) {
  const { supabase, company } = await requireCompany()

  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('company_id', company.id)
    .order('created_at', { ascending: false })
    .limit(300)

  const properties = data ?? []
  const notice = searchParams.saved ? NOTICES[searchParams.saved] : null

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">العقارات</h1>
          <p className="mt-1 text-sm text-gray-600">
            قائمة عقارات المكتب. تُستخدم لاقتراح عقارات مناسبة في صفحة كل عميل، ولا يعرضها المساعد على العملاء.
          </p>
        </div>
        <Link href="/dashboard/properties/new" className={buttonVariants({ className: 'gap-2' })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          إضافة عقار
        </Link>
      </div>

      {notice && <Notice className="mb-6">{notice}</Notice>}

      {error && (
        <p className="mb-6 text-sm text-red-700" role="alert">
          تعذر تحميل العقارات. حدّث الصفحة وحاول مرة أخرى.
        </p>
      )}

      {properties.length === 0 && !error ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Building2 className="mx-auto mb-3 h-8 w-8" aria-hidden="true" />
            <p>لم تُضف أي عقارات بعد.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <Link
              key={property.id}
              href={`/dashboard/properties/${property.id}`}
              className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="h-full hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge variant={property.status === 'available' ? 'default' : 'secondary'}>
                      {PROPERTY_STATUS_LABELS[property.status] ?? property.status}
                    </Badge>
                    <Badge variant="outline">
                      {LISTING_TYPE_LABELS[property.listing_type] ?? property.listing_type}
                    </Badge>
                  </div>
                  <h2 className="font-semibold text-lg leading-snug">{property.title}</h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {[
                      property.property_type,
                      [property.city, property.area].filter(Boolean).join(' - '),
                      property.rooms ? `${property.rooms} غرف` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'بدون تفاصيل'}
                  </p>
                  {property.price !== null && (
                    <p className="mt-3 font-semibold" dir="ltr" style={{ textAlign: 'right' }}>
                      {formatAmount(property.price, company.currency)}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
