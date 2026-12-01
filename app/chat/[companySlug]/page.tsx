import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MessageSquare } from 'lucide-react'
import { getCompanyBySlug } from '@/lib/auth/company'
import { CHAT_UI_STRINGS, languageDirection } from '@/lib/i18n/assistant'
import { ChatWindow } from '@/components/chat/ChatWindow'

export const dynamic = 'force-dynamic'

interface ChatPageProps {
  params: { companySlug: string }
}

// generateMetadata and the page both need the office; look it up once per request.
const loadCompany = cache(getCompanyBySlug)

export async function generateMetadata({ params }: ChatPageProps): Promise<Metadata> {
  const company = await loadCompany(params.companySlug).catch(() => null)
  return {
    title: company ? `${company.name} - LeadEstate AI` : 'LeadEstate AI',
    // Each office shares its own link; search engines should not list them.
    robots: { index: false, follow: false },
  }
}

export default async function ChatPage({ params }: ChatPageProps) {
  const company = await loadCompany(params.companySlug)

  if (!company) {
    notFound()
  }

  const language = company.settings.assistant_language
  const strings = CHAT_UI_STRINGS[language]

  return (
    <div className="h-dvh flex flex-col" dir={languageDirection(language)} lang={language}>
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3 shadow-sm">
        {company.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- office logos live on arbitrary hosts
          <img src={company.logo_url} alt="" className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
            <MessageSquare className="h-6 w-6 text-white" aria-hidden="true" />
          </div>
        )}
        <div>
          <h1 className="font-bold text-lg">{company.name}</h1>
          <p className="text-sm text-gray-500">{strings.subtitle}</p>
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <ChatWindow
          companySlug={company.slug}
          openingHook={company.settings.opening_hook || undefined}
          strings={strings}
        />
      </div>
    </div>
  )
}
