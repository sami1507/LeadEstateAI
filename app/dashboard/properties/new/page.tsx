import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import { createProperty } from '../actions'
import { PropertyForm } from '@/components/dashboard/PropertyForm'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Notice } from '@/components/ui/form'

const ERRORS: Record<string, string> = {
  invalid: 'تحقق من الحقول: العنوان مطلوب والسعر يجب أن يكون رقماً.',
  save: 'تعذر حفظ العقار. حاول مرة أخرى.',
}

export default async function NewPropertyPage({ searchParams }: { searchParams: { error?: string } }) {
  const { company } = await requireCompany()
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
          <h1 className="text-2xl font-semibold leading-none tracking-tight">إضافة عقار</h1>
        </CardHeader>
        <CardContent>
          {error && (
            <Notice variant="error" className="mb-4">
              {error}
            </Notice>
          )}
          <PropertyForm action={createProperty} currency={company.currency} submitLabel="إضافة العقار" />
        </CardContent>
      </Card>
    </div>
  )
}
