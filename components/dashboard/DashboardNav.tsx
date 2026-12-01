'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2, CalendarDays, Settings, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/dashboard', label: 'العملاء', icon: Users, exact: true, alsoActive: '/dashboard/leads' },
  { href: '/dashboard/appointments', label: 'المواعيد', icon: CalendarDays },
  { href: '/dashboard/properties', label: 'العقارات', icon: Building2 },
  { href: '/dashboard/settings', label: 'الإعدادات', icon: Settings },
]

export function DashboardNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="أقسام لوحة التحكم" className="flex gap-1 overflow-x-auto">
      {LINKS.map(({ href, label, icon: Icon, exact, alsoActive }) => {
        const active = exact
          ? pathname === href || (alsoActive ? pathname.startsWith(alsoActive) : false)
          : pathname.startsWith(href)

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors',
              active
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900'
            )}
          >
            <Icon className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
