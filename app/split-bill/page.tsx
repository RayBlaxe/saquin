'use client'

import Link from 'next/link'
import { ChevronRight, Plus, Users } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { EmptyState, ErrorBanner, ListSkeleton } from '@/components/shared/StateFeedback'
import { Button } from '@/components/ui/button'
import { useSplitBills } from '@/hooks/useSplitBills'
import { formatDate, formatRupiah } from '@/lib/formatters'
import { splitBillName } from '@/lib/splitBillView'
import { cn } from '@/lib/utils'
import type { SplitBillSummary } from '@/types'

const EXAMPLE = [
  { name: 'Kamu', detail: 'Sate ayam, es teh', amount: 48000 },
  { name: 'Budi', detail: 'Sate kambing, es jeruk', amount: 62000 },
  { name: 'Ani', detail: 'Gulai, es teh', amount: 40000 },
]

function NewButton() {
  return (
    <Button asChild className="h-11 rounded-lg shadow-none md:h-10">
      <Link href="/split-bill/new">
        <Plus className="h-4 w-4" aria-hidden="true" />
        Split Bill Baru
      </Link>
    </Button>
  )
}

function SplitBillRow({ bill }: { bill: SplitBillSummary }) {
  // The payer has nothing to settle, so they don't count towards "lunas".
  const debtors = bill.participants.filter((p) => p.id !== bill.payer_participant_id)
  const paidCount = debtors.filter((p) => p.paid).length
  const settled = paidCount === debtors.length
  const date =
    bill.receipt_date ?? new Date(bill.created_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })
  return (
    <li>
      <Link
        href={`/split-bill/${bill.id}`}
        className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-surface-2/60 focus-visible:-outline-offset-2 md:px-5"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{splitBillName(bill)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatDate(date)} · {bill.participants.length} orang
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums text-foreground">{formatRupiah(bill.total)}</p>
          <p className={cn('mt-0.5 text-xs font-medium tabular-nums', settled ? 'text-income' : 'text-warning')}>
            {settled ? 'Lunas semua' : `Lunas ${paidCount}/${debtors.length}`}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>
    </li>
  )
}

export default function SplitBillPage() {
  const { bills, loading, error, refetch } = useSplitBills()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Split Bill"
        description="Foto struk, bagi item, kirim tagihan"
        actions={bills.length > 0 ? <NewButton /> : undefined}
      />

      {error && <ErrorBanner title="Gagal memuat split bill" message={error} onRetry={refetch} />}

      {loading ? (
        <ListSkeleton rows={4} label="Memuat split bill" />
      ) : bills.length > 0 ? (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {bills.map((bill) => (
            <SplitBillRow key={bill.id} bill={bill} />
          ))}
        </ul>
      ) : (
        !error && (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <EmptyState
              icon={Users}
              title="Habis makan bareng?"
              description="Foto struknya, pilih siapa pesan apa, lalu kirim tagihan ke tiap orang lewat WhatsApp atau email."
              action={<NewButton />}
            />
            <div className="border-t border-border bg-surface-2/50 px-4 py-4 md:px-5">
              <p className="text-xs font-medium text-muted-foreground">Contoh hasilnya: makan bertiga, Rp 150.000</p>
              <ul className="mt-3 space-y-2.5">
                {EXAMPLE.map((person) => (
                  <li key={person.name} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-foreground">
                      <span className="font-medium">{person.name}</span>
                      <span className="text-muted-foreground"> · {person.detail}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-foreground">
                      {formatRupiah(person.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )
      )}
    </div>
  )
}
