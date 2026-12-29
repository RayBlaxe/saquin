import Link from 'next/link'
import { CONTAINER, HERO_BUTTON, HERO_BUTTON_SECONDARY } from '@/components/landing/styles'
import { Button } from '@/components/ui/button'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

export function ClosingCta() {
  return (
    // The lime end stays clear of the text: below it on mobile, beside it on desktop.
    <section
      aria-labelledby="closing-title"
      className="bg-linear-to-b from-hero from-70% to-hero-accent text-hero-foreground lg:bg-linear-to-r lg:from-50%"
    >
      <div className={cn(CONTAINER, 'pb-44 pt-20 lg:py-28')}>
        <div className="max-w-xl">
          <h2 id="closing-title" className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.1]">
            Mulai rapikan uangmu hari ini
          </h2>
          <p className="mt-4 max-w-md text-pretty text-hero-muted lg:text-lg">
            {formatRupiah(PLAN.price)} sekali bayar. Setelah itu, semua fitur jadi milikmu selamanya.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild className={HERO_BUTTON}>
              <Link href="/register">Daftar sekarang</Link>
            </Button>
            <Button asChild className={HERO_BUTTON_SECONDARY}>
              <Link href="/login">Masuk</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
