'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/button'

/**
 * Two-step destructive button for use inside a <form>: the first click only
 * arms it, the second one submits the form.
 */
export function ConfirmButton({
  label,
  confirmLabel = 'تأكيد الحذف',
}: {
  label: string
  confirmLabel?: string
}) {
  const [armed, setArmed] = useState(false)
  const { pending } = useFormStatus()

  if (!armed) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setArmed(true)}>
        {label}
      </Button>
    )
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Button type="submit" variant="destructive" size="sm" disabled={pending}>
        {confirmLabel}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setArmed(false)} disabled={pending}>
        إلغاء
      </Button>
    </span>
  )
}
