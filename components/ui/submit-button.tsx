'use client'

import { useFormStatus } from 'react-dom'
import { Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'

/** Submit button that disables itself and shows a spinner while its form is being sent. */
export function SubmitButton({ children, disabled, ...props }: ButtonProps) {
  const { pending } = useFormStatus()

  return (
    <Button type="submit" disabled={pending || disabled} aria-busy={pending} {...props}>
      {pending && <Loader2 className="ml-2 h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  )
}
