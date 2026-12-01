import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { z } from 'zod'
import { requireCompany } from '@/lib/auth/session'
import { deleteProperty, updateProperty } from '../actions'
import { PropertyForm } from '@/components/dashboard/PropertyForm'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { ConfirmButton } from '@/components/ui/confirm-button'
import { Notice } from '@/components/ui/form'

const ERRORS: Record<string, string> = {
  invalid: 'تحقق من الحقول: العنوان مطلوب والسعر يجب أن يكون رقماً.',
  save: 'تعذر حفظ التغييرات. حاول مرة أخرى.',
}

export default async function EditPropertyPage({
  params,
  searchParams,
}: {
  params: { propertyId: string }
  searchParams: { error?: string }
}) {
  const { supabase, company } = await requireCompany()

  const propertyId = z.string().uuid().safeParse(params.propertyId)
  if (!propertyId.success) {
    notFound()
  }

  const { data: property } = await supabase
    .from('properties')
    .select('*')
    .eq('id', propertyId.data)
    .eq('company_id', company.id)
    .maybeSingle()

  if (!property) {
    notFound()
  }

  const error = searchParams.error ? ERRORS[searchParams.error] ?? ERRORS.save : null

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard/properties"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        العودة إلى العقارات
      </Link>

      <Card>
        <CardHeader>
          <h1 className="text-2xl font-semibold leading-none tracking-tight">تعديل العقار</h1>
        </CardHeader>
        <CardContent>
          {error && (
            <Notice variant="error" className="mb-4">
              {error}
            </Notice>
          )}
          <PropertyForm
            action={updateProperty}
            property={property}
            currency={company.currency}
            submitLabel="حفظ التعديلات"
          />
        </CardContent>
      </Card>

      <form action={deleteProperty} className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-white p-4">
        <input type="hidden" name="propertyId" value={property.id} />
        <p className="text-sm text-gray-600">حذف العقار نهائي ولا يمكن التراجع عنه.</p>
        <ConfirmButton label="حذف العقار" />
      </form>
    </div>
  )
}
