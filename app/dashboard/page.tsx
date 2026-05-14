import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getUserCompanies } from '@/lib/auth/company'
import { LeadStats } from '@/components/dashboard/LeadStats'
import { LeadCard } from '@/components/dashboard/LeadCard'
import { Button } from '@/components/ui/button'
import { LogOut, Filter } from 'lucide-react'
import Link from 'next/link'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { filter?: string }
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const companies = await getUserCompanies(user.id)
  
  if (!companies || companies.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">لا توجد شركات مرتبطة بحسابك</h1>
          <p className="text-gray-600 mb-4">يرجى التواصل مع المسؤول لإضافتك إلى شركة</p>
        </div>
      </div>
    )
  }

  const companyId = (companies[0] as any).company_id

  let query = supabase
    .from('leads')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })

  const filter = searchParams.filter
  if (filter && ['Hot', 'Warm', 'Cold'].includes(filter)) {
    query = query.eq('label', filter)
  }

  const { data: leads } = await query

  const stats = {
    total: leads?.length || 0,
    hot: leads?.filter((l: any) => l.label === 'Hot').length || 0,
    warm: leads?.filter((l: any) => l.label === 'Warm').length || 0,
    cold: leads?.filter((l: any) => l.label === 'Cold').length || 0,
    newLeads: leads?.filter((l: any) => l.status === 'new').length || 0,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">لوحة التحكم</h1>
            <p className="text-sm text-gray-600">
              {(companies[0] as any).companies?.name || 'شركتك'}
            </p>
          </div>
          <form action="/api/auth/signout" method="post">
            <Button variant="outline" type="submit">
              <LogOut className="h-4 w-4 ml-2" />
              تسجيل الخروج
            </Button>
          </form>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <LeadStats {...stats} />

        <div className="mt-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold">العملاء المحتملون</h2>
          <div className="flex gap-2">
            <Link href="/dashboard">
              <Button variant={!filter ? 'default' : 'outline'} size="sm">
                الكل
              </Button>
            </Link>
            <Link href="/dashboard?filter=Hot">
              <Button variant={filter === 'Hot' ? 'default' : 'outline'} size="sm">
                🔥 Hot
              </Button>
            </Link>
            <Link href="/dashboard?filter=Warm">
              <Button variant={filter === 'Warm' ? 'default' : 'outline'} size="sm">
                ⚡ Warm
              </Button>
            </Link>
            <Link href="/dashboard?filter=Cold">
              <Button variant={filter === 'Cold' ? 'default' : 'outline'} size="sm">
                ❄️ Cold
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {leads && leads.length > 0 ? (
            leads.map((lead: any) => <LeadCard key={lead.id} lead={lead} />)
          ) : (
            <div className="col-span-full text-center py-12 text-gray-500">
              لا توجد عملاء محتملون بعد
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
