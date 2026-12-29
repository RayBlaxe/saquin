'use client'

import Link from 'next/link'
import { CheckCircle2, Circle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useQuickAdd } from '@/context/QuickAddContext'
import { cn } from '@/lib/utils'

interface Props {
  hasBalance: boolean
  hasTransaction: boolean
  hasBudget: boolean
}

interface Step {
  title: string
  description: string
  actionLabel: string
  done: boolean
  /** Where the step is done. Without it the step opens the quick-add form. */
  href?: string
}

const ACTION_CLASS = 'h-11 shrink-0 rounded-lg px-3 shadow-none md:h-10'

/** First steps for a new user. The dashboard shows it until every step is done. */
export function GettingStarted({ hasBalance, hasTransaction, hasBudget }: Props) {
  const openQuickAdd = useQuickAdd()

  const steps: Step[] = [
    {
      title: 'Isi saldo dompet',
      description: 'Samakan dengan saldo rekening, e-wallet, dan uang tunaimu.',
      actionLabel: 'Isi saldo',
      done: hasBalance,
      href: '/wallets',
    },
    {
      title: 'Catat transaksi pertamamu',
      description: 'Mulai dari yang terakhir kamu beli.',
      actionLabel: 'Catat',
      done: hasTransaction,
    },
    {
      title: 'Atur anggaran bulan ini',
      description: 'Batas aman belanja harianmu dihitung dari sini.',
      actionLabel: 'Atur',
      done: hasBudget,
      href: '/budgets',
    },
  ]
  const doneCount = steps.filter((step) => step.done).length
  const nextStep = steps.find((step) => !step.done)

  return (
    <section
      aria-labelledby="getting-started-title"
      className="overflow-hidden rounded-xl border border-border bg-card"
    >
      <div className="flex items-baseline justify-between gap-3 border-b border-border px-4 py-4 md:px-5">
        <h2 id="getting-started-title" className="text-base font-semibold text-foreground">
          Mulai dari sini
        </h2>
        <p className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {doneCount} dari {steps.length} selesai
        </p>
      </div>

      <ol className="divide-y divide-border">
        {steps.map((step) => {
          const StatusIcon = step.done ? CheckCircle2 : Circle
          // Only the next step gets the filled button, so there is one clear thing to do.
          const variant = step === nextStep ? 'default' : 'outline'
          return (
            <li key={step.title} className="flex items-center gap-3 px-4 py-3 md:px-5">
              <StatusIcon
                className={cn('h-5 w-5 shrink-0', step.done ? 'text-income' : 'text-muted-foreground')}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm font-medium', step.done ? 'text-muted-foreground' : 'text-foreground')}>
                  {step.title}
                  {step.done && <span className="sr-only"> (selesai)</span>}
                </p>
                {!step.done && <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>}
              </div>
              {!step.done && step.href && (
                <Button asChild variant={variant} className={ACTION_CLASS}>
                  <Link href={step.href}>{step.actionLabel}</Link>
                </Button>
              )}
              {!step.done && !step.href && (
                <Button type="button" variant={variant} onClick={openQuickAdd} className={ACTION_CLASS}>
                  {step.actionLabel}
                </Button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
