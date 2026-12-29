import { BadgeCheck } from 'lucide-react'
import { HelpCard } from '@/components/shared/HelpCard'
import { Button } from '@/components/ui/button'
import { PLAN, type EntitlementRow, type PaymentStatus } from '@/lib/billing'
import { formatRupiah, formatTimestampDate } from '@/lib/formatters'
import type { PaymentOrderRow } from '@/lib/payments/orders'
import { cn } from '@/lib/utils'

const STATUS: Record<PaymentStatus, { label: string; className: string }> = {
  paid: { label: 'Berhasil', className: 'text-income' },
  pending: { label: 'Menunggu', className: 'text-warning' },
  expired: { label: 'Kedaluwarsa', className: 'text-muted-foreground' },
  failed: { label: 'Gagal', className: 'text-expense' },
}

interface Props {
  entitlement: EntitlementRow
  orders: PaymentOrderRow[]
}

/** What /billing shows once the user has access. */
export function ActiveAccess({ entitlement, orders }: Props) {
  const duration = entitlement.expires_at
    ? `Berlaku sampai ${formatTimestampDate(entitlement.expires_at)}`
    : 'Akses selamanya'
  const summary = entitlement.expires_at
    ? 'Semua fitur SaquIn sudah terbuka.'
    : 'Semua fitur SaquIn sudah terbuka. Tidak ada tagihan bulanan.'

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section aria-labelledby="active-title" className="rounded-2xl bg-hero p-5 text-hero-foreground sm:p-7">
        <BadgeCheck className="h-10 w-10 text-hero-accent" aria-hidden="true" />
        <h1 id="active-title" className="mt-4 text-2xl font-semibold tracking-tight">
          Akses Aktif
        </h1>
        <p className="mt-1 text-base">
          {PLAN.name} · {duration}
        </p>
        <p className="mt-3 text-pretty text-sm text-hero-muted">{summary}</p>
        <p className="mt-1 text-sm text-hero-muted">Aktif sejak {formatTimestampDate(entitlement.granted_at)}</p>
        <Button
          asChild
          className="mt-6 h-12 w-full bg-hero-accent text-base text-hero shadow-none hover:bg-hero-accent/90"
        >
          {/* A full load: the router may still hold a redirect to this page. */}
          <a href="/">Buka SaquIn</a>
        </Button>
      </section>

      <section aria-labelledby="history-title" className="overflow-hidden rounded-xl border border-border bg-card">
        <h2
          id="history-title"
          className="border-b border-border px-4 py-4 text-base font-semibold text-foreground md:px-5"
        >
          Riwayat pembayaran
        </h2>
        {orders.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground md:px-5">Belum ada pembayaran.</p>
        ) : (
          <ul className="divide-y divide-border">
            {orders.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3 px-4 py-3 md:px-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {formatTimestampDate(order.paid_at ?? order.created_at)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{order.external_id}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums text-foreground">{formatRupiah(order.amount)}</p>
                  <p className={cn('text-xs font-medium', STATUS[order.status].className)}>
                    {STATUS[order.status].label}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <HelpCard />
    </div>
  )
}
