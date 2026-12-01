'use client'

import { useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

interface ErrorStateProps {
  error: Error & { digest?: string }
  reset: () => void
  title: string
  fullScreen?: boolean
}

export function ErrorState({ error, reset, title, fullScreen = false }: ErrorStateProps) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const router = useRouter()
  const [pending, startTransition] = useTransition()

  // reset() alone only re-renders the client tree; the failed server
  // components have to be fetched again as well.
  function retry() {
    startTransition(() => {
      router.refresh()
      reset()
    })
  }

  return (
    <div className={fullScreen ? 'min-h-screen flex items-center justify-center bg-gray-50 p-4' : 'py-16 px-4'}>
      <div className="mx-auto max-w-md text-center" role="alert">
        <h1 className="text-2xl font-bold mb-3">{title}</h1>
        <p className="text-gray-600 mb-6">
          حدث خطأ أثناء تحميل البيانات. حاول مرة أخرى، وإذا تكرر الخطأ تواصل مع المسؤول.
        </p>
        {error.digest && (
          <p className="text-xs text-gray-400 mb-6" dir="ltr">
            Error ID: {error.digest}
          </p>
        )}
        <Button onClick={retry} disabled={pending}>
          إعادة المحاولة
        </Button>
      </div>
    </div>
  )
}
