import Link from 'next/link'
import { Check } from 'lucide-react'
import { HeroVisual } from '@/components/landing/HeroVisual'
import { CONTAINER, HERO_BUTTON, HERO_BUTTON_SECONDARY } from '@/components/landing/styles'
import { Button } from '@/components/ui/button'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

const TRUST_POINTS = [
  'Sekali bayar, seumur hidup',
  'Bisa dipasang di HP, tablet & desktop',
  'Semua bank & e-wallet Indonesia',
]

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="overflow-x-clip bg-hero-deep text-hero-foreground">
      <div className={cn(CONTAINER, 'grid items-center pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:pt-0')}>
        <div className="lg:py-20">
          <p className="inline-flex rounded-md border border-hero-accent/35 px-3 py-1.5 text-sm font-medium text-hero-accent">
            Sekali bayar {formatRupiah(PLAN.price)} · akses selamanya
          </p>
          <h1
            id="hero-title"
            className="mt-6 text-[2.75rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-6xl xl:text-7xl"
          >
            <span className="block">Saku pintar,</span> <span className="block">catatan rapi.</span>
          </h1>
          <p className="mt-6 max-w-lg text-pretty text-base leading-relaxed text-hero-muted lg:text-lg lg:leading-relaxed">
            Aplikasi catatan keuangan untuk catat pengeluaran, atur anggaran, pantau semua dompet bank & e-wallet,
            tanya AI, scan struk, dan bagi tagihan bareng teman.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild className={HERO_BUTTON}>
              <Link href="/register">
                Mulai sekarang · {formatRupiah(PLAN.price)}
                <s className="hidden text-sm font-medium text-hero/75 min-[375px]:inline">
                  <span className="sr-only">harga normal </span>
                  {formatRupiah(PLAN.priceNormal)}
                </s>
              </Link>
            </Button>
            <Button asChild className={HERO_BUTTON_SECONDARY}>
              <Link href="/login">Aku sudah punya akun</Link>
            </Button>
          </div>

          <ul className="mt-8 flex flex-col gap-2.5 text-sm text-hero-muted sm:flex-row sm:flex-wrap sm:gap-x-6">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-hero-accent" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <HeroVisual />
      </div>
    </section>
  )
}
