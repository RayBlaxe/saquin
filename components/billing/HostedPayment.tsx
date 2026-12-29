'use client'

import { formatCountdown, useTimeLeft } from '@/components/billing/QrisPayment'
import { PLAN, type CheckoutOrder } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'

interface Props {
  order: CheckoutOrder
  /** Called once, when the time to pay runs out. */
  onExpire: () => void
}

/** Shown instead of the QR when the order is paid on SumoPod's own page. */
export function HostedPayment({ order, onExpire }: Props) {
  const timeLeft = useTimeLeft(order.expiresAt, onExpire)

  return (
    <div className="text-center">
      <p className="text-sm text-hero-muted">
        {PLAN.name} · {PLAN.label}
      </p>
      <p className="mt-1 text-[32px] font-semibold leading-tight tracking-tight tabular-nums text-hero-accent">
        {formatRupiah(order.amount)}
      </p>

      <h2 className="mt-5 text-xl font-semibold tracking-tight">Lanjutkan pembayaran di SumoPod</h2>
      <p className="mx-auto mt-2 max-w-sm text-pretty text-sm">
        Kode QRIS-nya ada di halaman pembayaran SumoPod. Scan pakai aplikasi bank atau e-wallet apa pun.
      </p>

      <p className="mt-4 text-sm text-hero-muted">
        Bayar sebelum{' '}
        <span role="timer" className="font-semibold tabular-nums text-hero-foreground">
          {timeLeft === null ? '--:--' : formatCountdown(timeLeft)}
        </span>
      </p>
      <p role="status" className="mt-4 flex items-center justify-center gap-2 text-xs text-hero-muted">
        <span className="pulse-dot h-2 w-2 shrink-0 rounded-full bg-hero-accent" aria-hidden="true" />
        Setelah bayar, halaman ini otomatis aktif — biarkan tetap terbuka.
      </p>
    </div>
  )
}
