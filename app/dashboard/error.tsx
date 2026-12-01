'use client'

import { ErrorState } from '@/components/layout/ErrorState'

// Catches errors thrown by a dashboard page; the header and navigation stay visible.
export default function DashboardError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} title="تعذر تحميل الصفحة" />
}
