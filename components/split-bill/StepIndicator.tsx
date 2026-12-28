import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  steps: readonly string[]
  current: number
  /** Go back to a finished step. Later steps are reached with the main button. */
  onSelect: (index: number) => void
}

export function StepIndicator({ steps, current, onSelect }: Props) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Langkah split bill">
      {steps.map((label, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={label}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onSelect(index)}
              aria-current={active ? 'step' : undefined}
              className="flex min-h-11 w-full flex-col gap-2 text-left"
            >
              <span className={cn('h-1 w-full rounded-full', done || active ? 'bg-primary' : 'bg-muted')} />
              <span
                className={cn(
                  'flex items-center gap-1 text-xs',
                  active ? 'font-semibold text-foreground' : 'font-medium text-muted-foreground'
                )}
              >
                {done && <Check className="h-3 w-3 shrink-0 text-primary" aria-label="Selesai" />}
                {label}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
