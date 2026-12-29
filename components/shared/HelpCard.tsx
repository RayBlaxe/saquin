import Link from 'next/link'
import { ChevronRight, CircleHelp, Mail } from 'lucide-react'
import { mailtoLink } from '@/lib/contacts'
import { SUPPORT_EMAIL } from '@/lib/support'

const GREETING = 'Halo admin SaquIn, aku butuh bantuan: '

const ROW_CLASS =
  'flex items-center gap-3 px-4 py-4 transition-colors hover:bg-surface-2 focus-visible:-outline-offset-2 md:px-5'
const ICON_CLASS = 'h-5 w-5 shrink-0 text-muted-foreground'

/** Ways to reach support from inside the app. */
export function HelpCard() {
  return (
    <section aria-labelledby="help-title" className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="border-b border-border px-4 py-4 md:px-5">
        <h2 id="help-title" className="text-base font-semibold text-foreground">
          Butuh bantuan?
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Ada kendala akun, pembayaran, atau fitur? Email kami.
        </p>
      </div>
      <div className="divide-y divide-border">
        <a href={mailtoLink(SUPPORT_EMAIL, 'Bantuan SaquIn', GREETING)} className={ROW_CLASS}>
          <Mail className={ICON_CLASS} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">Email</span>
            <span className="block truncate text-xs text-muted-foreground">{SUPPORT_EMAIL}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </a>
        <Link href="/kontak" className={ROW_CLASS}>
          <CircleHelp className={ICON_CLASS} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">Halaman bantuan</span>
            <span className="block text-xs text-muted-foreground">Jam balas dan info yang perlu kamu siapkan</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
