import Link from 'next/link'
import { Check } from 'lucide-react'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { Button } from '@/components/ui/button'
import { PLAN, PLAN_DISCOUNT_PERCENT } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

const STEPS = [
  { title: 'Daftar akun', description: 'Cukup buat username dan password.' },
  { title: 'Scan QRIS', description: 'Pakai aplikasi bank atau e-wallet yang sudah kamu punya.' },
  { title: 'Langsung pakai', description: 'Akses terbuka begitu pembayaranmu terkonfirmasi.' },
]

const INCLUDED = [
  'Catat pemasukan & pengeluaran',
  'Semua dompet, bank & e-wallet',
  'Anggaran & metode 50/30/20',
  'Aset & kekayaan bersih',
  'Target tabungan & tagihan rutin',
  'AI Advisor & scan struk',
  'Split Bill lewat WhatsApp/email',
  'Laporan, export & kategori custom',
]

/** Torn bottom edge of the receipt. */
const TORN_EDGE =
  '[mask:conic-gradient(from_-45deg_at_bottom,transparent,black_1deg_89deg,transparent_90deg)_50%/16px_100%]'

/** The price as what it really is: a receipt with one line to pay. */
function PriceReceipt() {
  return (
    <div className="mx-auto w-full max-w-md drop-shadow-xl">
      <div className={cn('rounded-t-2xl bg-card px-5 pb-10 pt-7 dark:bg-secondary sm:px-8', TORN_EDGE)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold tracking-tight text-foreground">Paket {PLAN.name}</h3>
          <p className="rounded-md bg-hero-accent px-2.5 py-1 text-xs font-semibold text-hero">
            Promo peluncuran · Hemat {PLAN_DISCOUNT_PERCENT}%
          </p>
        </div>

        <dl className="mt-6 space-y-2.5 border-t border-dashed border-input pt-5 text-sm">
          <div className="flex justify-between gap-4 text-muted-foreground">
            <dt>Harga normal</dt>
            <dd className="tabular-nums">
              <s>{formatRupiah(PLAN.priceNormal)}</s>
            </dd>
          </div>
          <div className="flex justify-between gap-4 text-muted-foreground">
            <dt>Potongan promo</dt>
            <dd className="tabular-nums">{formatRupiah(PLAN.price - PLAN.priceNormal)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-2 text-foreground">
            <dt className="text-base font-semibold">Total</dt>
            <dd className="text-[44px] font-semibold leading-none tracking-tight tabular-nums">
              {formatRupiah(PLAN.price)}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-right text-sm font-medium text-foreground">Sekali bayar, akses selamanya</p>

        <ul className="mt-6 space-y-2.5 border-t border-dashed border-input pt-6 text-sm text-foreground">
          {INCLUDED.map((feature) => (
            <li key={feature} className="flex gap-3">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>

        <Button asChild className="mt-7 h-12 w-full text-base shadow-none">
          <Link href="/register">Daftar & bayar QRIS</Link>
        </Button>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Bayar via QRIS — GoPay, OVO, DANA, ShopeePay, m-banking
        </p>
      </div>
    </div>
  )
}

export function PricingSection() {
  return (
    <section id="harga" aria-labelledby="harga-title" className={cn(SECTION, 'bg-surface-2')}>
      <div className={cn(CONTAINER, 'grid items-center gap-12 lg:grid-cols-2 lg:gap-20')}>
        <div>
          <h2 id="harga-title" className={SECTION_TITLE}>
            Satu harga, bayar sekali saja
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4 max-w-prose')}>
            Semua fitur langsung terbuka. Tidak ada tagihan bulan depan, tidak ada paket yang lebih mahal.
          </p>
          <ol className="mt-10 space-y-6">
            {STEPS.map(({ title, description }, i) => (
              <li key={title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hero text-sm font-semibold tabular-nums text-hero-accent"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-foreground">{title}</h3>
                  <p className="mt-0.5 max-w-md text-pretty text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <PriceReceipt />
      </div>
    </section>
  )
}
