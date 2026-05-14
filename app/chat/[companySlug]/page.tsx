import { notFound } from 'next/navigation'
import { getCompanyBySlug } from '@/lib/auth/company'
import { ChatWindow } from '@/components/chat/ChatWindow'
import { MessageSquare } from 'lucide-react'

export default async function ChatPage({
  params,
}: {
  params: { companySlug: string }
}) {
  let company
  try {
    company = await getCompanyBySlug(params.companySlug)
  } catch (error) {
    notFound()
  }

  if (!company || !company.is_active) {
    notFound()
  }

  const settings = Array.isArray(company.settings) ? company.settings[0] : company.settings

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3 shadow-sm">
        {company.logo_url ? (
          <img
            src={company.logo_url}
            alt={company.name}
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
            <MessageSquare className="h-6 w-6 text-white" />
          </div>
        )}
        <div>
          <h1 className="font-bold text-lg">{company.name}</h1>
          <p className="text-sm text-gray-500">مساعد العقارات الذكي</p>
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <ChatWindow
          companyName={company.name}
          companySlug={params.companySlug}
          openingHook={settings?.opening_hook || undefined}
        />
      </div>
    </div>
  )
}
