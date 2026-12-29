import Link from 'next/link'
import { CONTAINER } from '@/components/landing/styles'
import { ThemeToggle } from '@/components/shared/ThemeToggle'
import { cn } from '@/lib/utils'

const LINK_CLASS =
  'flex h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground'

export function LandingFooter() {
  return (
    <footer className="pb-[env(safe-area-inset-bottom)]">
      <div className={cn(CONTAINER, 'flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between')}>
        <div>
          <div className="flex items-center gap-2.5">
            <img src="/icons/icon.svg" alt="" width={28} height={28} loading="lazy" className="h-7 w-7" />
            <span className="font-semibold tracking-tight text-foreground">SaquIn</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Dibuat untuk keuangan yang lebih rapi</p>
          <p className="mt-1 text-sm text-muted-foreground">© 2026 SaquIn</p>
        </div>
        <div className="-ml-3 flex items-center gap-1 sm:ml-0">
          <Link href="/login" className={LINK_CLASS}>
            Masuk
          </Link>
          <Link href="/register" className={LINK_CLASS}>
            Daftar
          </Link>
          <Link href="/kontak" className={LINK_CLASS}>
            Kontak
          </Link>
          <ThemeToggle size="lg" className="ml-2" />
        </div>
      </div>
    </footer>
  )
}
