import type { Metadata } from 'next'
import { ExternalLink, LogOut } from 'lucide-react'
import { requireCompany } from '@/lib/auth/session'
import { ROLE_LABELS } from '@/lib/labels'
import { DashboardNav } from '@/components/dashboard/DashboardNav'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'لوحة التحكم - LeadEstate AI',
  robots: { index: false, follow: false },
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { company, role } = await requireCompany()

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 pt-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xl font-bold truncate">{company.name}</p>
            <p className="text-sm text-gray-600">لوحة التحكم · {ROLE_LABELS[role] ?? role}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`/chat/${company.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-accent"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              صفحة المحادثة
            </a>
            <form action="/api/auth/signout" method="post">
              <Button variant="outline" type="submit" size="sm">
                <LogOut className="h-4 w-4 ml-2" aria-hidden="true" />
                تسجيل الخروج
              </Button>
            </form>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-2">
          <DashboardNav />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  )
}
