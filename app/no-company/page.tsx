import { redirect } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { getSessionContext } from '@/lib/auth/session'
import { Button } from '@/components/ui/button'

export default async function NoCompanyPage() {
  const context = await getSessionContext()

  if (!context) {
    redirect('/login')
  }
  if (context.company) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold mb-4">لا يوجد مكتب مرتبط بحسابك</h1>
        <p className="text-gray-600 mb-2">
          تم تسجيل دخولك بالبريد <span dir="ltr">{context.user.email}</span>، لكن الحساب غير مضاف إلى أي مكتب بعد.
        </p>
        <p className="text-gray-600 mb-6">يرجى التواصل مع المسؤول لإضافتك إلى مكتبك.</p>
        <form action="/api/auth/signout" method="post">
          <Button variant="outline" type="submit">
            <LogOut className="h-4 w-4 ml-2" aria-hidden="true" />
            تسجيل الخروج
          </Button>
        </form>
      </div>
    </div>
  )
}
