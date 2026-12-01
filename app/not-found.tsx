import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md text-center">
        <p className="text-5xl font-bold text-primary mb-4" dir="ltr">
          404
        </p>
        <h1 className="text-2xl font-bold mb-3">الصفحة غير موجودة</h1>
        <p className="text-gray-600 mb-6">
          الرابط غير صحيح أو لم يعد متاحاً. إذا وصلك من مكتب عقاري، اطلب منهم الرابط المحدّث.
        </p>
        <Link href="/" className={buttonVariants()}>
          العودة للصفحة الرئيسية
        </Link>
      </div>
    </div>
  )
}
