import Link from 'next/link'
import { CONTAINER } from '@/components/landing/styles'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** The underline grows from the left on hover and keyboard focus. */
const ANCHOR_CLASS =
  'relative flex h-10 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors duration-200 ease-out hover:text-foreground after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-200 after:ease-out hover:after:scale-x-100 focus-visible:after:scale-x-100'

const ANCHORS = [
  { href: '#fitur', label: 'Fitur' },
  { href: '#split-bill', label: 'Split Bill' },
  { href: '#harga', label: 'Harga' },
  { href: '#faq', label: 'FAQ' },
]

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className={cn(CONTAINER, 'flex h-16 items-center justify-between gap-4')}>
        {/* Not a link to "/": the router would cache its redirect back here and
            reuse it right after signing in. */}
        <a href="#landing" aria-label="SaquIn, kembali ke atas" className="flex h-11 items-center gap-2.5 rounded-lg">
          <img src="/icons/icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
          <span className="text-lg font-semibold tracking-tight text-foreground">SaquIn</span>
        </a>

        <nav aria-label="Bagian halaman" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {ANCHORS.map(({ href, label }) => (
              <li key={href}>
                <a href={href} className={ANCHOR_CLASS}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" className="h-11 px-3">
            <Link href="/login">Masuk</Link>
          </Button>
          <Button asChild className="h-11 px-4 shadow-none">
            <Link href="/register">Daftar</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
