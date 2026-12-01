'use client'

import { ErrorState } from '@/components/layout/ErrorState'

// Catches everything below the root layout, including errors thrown by the
// dashboard layout itself (a segment's own error.tsx does not cover its layout).
export default function RootError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState {...props} title="حدث خطأ غير متوقع" fullScreen />
}
