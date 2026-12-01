'use client'

import { useEffect, useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { Select } from '@/components/ui/form'
import { cn } from '@/lib/utils'

interface StatusSelectProps {
  id: string
  /** Accessible name of the control. */
  label: string
  value: string
  options: Record<string, string>
  /** Server action that saves the new value. */
  action: (value: string) => Promise<{ ok: boolean; error?: string }>
  className?: string
}

/** A select that saves as soon as the value changes, and rolls back if saving fails. */
export function StatusSelect({ id, label, value, options, action, className }: StatusSelectProps) {
  const [current, setCurrent] = useState(value)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, startTransition] = useTransition()

  // Follow the server when the stored value changes underneath this control
  // (another tab, another agent, or a refresh after a related action).
  useEffect(() => {
    setCurrent(value)
  }, [value])

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value
    const previous = current

    setCurrent(next)
    setError(null)
    setSaved(false)

    startTransition(async () => {
      try {
        const result = await action(next)
        if (result.ok) {
          setSaved(true)
        } else {
          setCurrent(previous)
          setError(result.error ?? 'تعذر الحفظ')
        }
      } catch {
        setCurrent(previous)
        setError('تعذر الحفظ')
      }
    })
  }

  return (
    <div className={className}>
      <div className="relative">
        <Select id={id} aria-label={label} value={current} onChange={handleChange} disabled={pending}>
          {Object.entries(options).map(([optionValue, text]) => (
            <option key={optionValue} value={optionValue}>
              {text}
            </option>
          ))}
        </Select>
        {pending && (
          <Loader2 className="absolute left-8 top-3 h-4 w-4 animate-spin text-gray-500" aria-hidden="true" />
        )}
      </div>
      <p className={cn('mt-1 min-h-[1rem] text-xs', error ? 'text-red-700' : 'text-green-700')} aria-live="polite">
        {error ?? (saved && !pending ? 'تم الحفظ' : '')}
      </p>
    </div>
  )
}
