import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft, AtSign, Mail } from 'lucide-react'
import { InstagramIcon } from '@/components/shared/SocialIcons'
import { CONTAINER, SECTION, SECTION_TITLE } from '@/components/landing/styles'
import { INSTAGRAM_URL, THREADS_URL } from '@/lib/social'
import { SUPPORT_EMAIL } from '@/lib/support'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Kontak & Bantuan',
  description: `Hubungi tim SaquIn lewat email ${SUPPORT_EMAIL} untuk bantuan akun, pembayaran, atau pertanyaan lain.`,
  alternates: { canonical: '/kontak' },
}

const HELP_TOPICS = [
  { title: 'Lupa password', body: 'Sebutkan username-mu. Kami bantu reset setelah mencocokkan data pembayaran atau email.' },
  { title: 'Kendala pembayaran QRIS', body: 'Kirim bukti pembayaran atau kode order kalau ada — kami cek dan aktifkan aksesmu.' },
  { title: 'Pertanyaan lain', body: 'Fitur, split bill, install aplikasi di perangkat, atau kerja sama — tulis saja lewat email di atas.' },
]

export default function KontakPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className={cn(CONTAINER, 'flex items-center justify-between py-5')}>
        <Link href="/welcome" className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <img src="/icons/icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
          <span className="text-lg font-semibold tracking-tight">SaquIn</span>
        </Link>
        <Link
          href="/welcome"
          className="flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke beranda
        </Link>
      </div>

      <section className={cn(SECTION, 'border-t border-border pt-12 pb-20 sm:pt-16')}>
        <div className={CONTAINER}>
          <p className="inline-flex rounded-md border border-primary/35 px-3 py-1.5 text-sm font-medium text-primary">
            Bantuan SaquIn
          </p>
          <h1 className={cn(SECTION_TITLE, 'mt-6 max-w-2xl')}>Ada kendala? Hubungi kami langsung.</h1>
          <p className="mt-4 max-w-xl text-pretty text-lg text-muted-foreground">
            Tim SaquIn diurus langsung oleh pembuatnya — jadi pesanmu dibaca orang, bukan bot. Balasan biasanya di hari
            yang sama, Senin–Sabtu jam 08.00–21.00 WIB.
          </p>

          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Bantuan SaquIn')}`}
            className="mt-10 flex max-w-2xl flex-col rounded-2xl border border-border bg-card transition-colors duration-200 ease-out hover:border-primary/50 sm:flex-row"
          >
            <span className="flex flex-1 items-start gap-4 p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Mail className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-muted-foreground">Email</span>
                <span className="mt-0.5 block break-words text-xl font-semibold tracking-tight">{SUPPORT_EMAIL}</span>
                <span className="mt-2 block text-sm text-muted-foreground">Ketuk untuk menulis email ke kami.</span>
              </span>
            </span>
            <span className="flex flex-col justify-center border-t border-border px-6 py-4 text-sm sm:border-l sm:border-t-0">
              <span className="text-muted-foreground">Jam balas</span>
              <span className="mt-0.5 font-medium">Senin–Sabtu</span>
              <span className="tabular-nums">08.00–21.00 WIB</span>
            </span>
          </a>

          <div className="mt-8">
            <p className="text-sm font-medium text-foreground">Ikuti kabar SaquIn</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href={THREADS_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="SaquIn di Threads (@saquin.id)"
                className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:border-primary/50 hover:text-foreground"
              >
                <AtSign className="h-4 w-4" aria-hidden="true" />
                Threads <span className="text-muted-foreground/80">@saquin.id</span>
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="SaquIn di Instagram (@saquin.id)"
                className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:border-primary/50 hover:text-foreground"
              >
                <InstagramIcon className="h-4 w-4" />
                Instagram <span className="text-muted-foreground/80">@saquin.id</span>
              </a>
            </div>
          </div>

          <dl className="mt-12 grid gap-8 border-t border-border pt-10 md:grid-cols-3">
            {HELP_TOPICS.map(({ title, body }) => (
              <div key={title}>
                <dt className="font-semibold text-foreground">{title}</dt>
                <dd className="mt-1.5 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">{body}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-12 text-sm text-muted-foreground">
            Belum punya akun?{' '}
            <Link href="/register" className="font-medium text-primary underline underline-offset-4">
              Daftar di sini
            </Link>{' '}
            · Sudah punya akun?{' '}
            <Link href="/login" className="font-medium text-primary underline underline-offset-4">
              Masuk
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
