import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft, Mail, MessageCircle } from 'lucide-react'
import { CONTAINER, SECTION, SECTION_TITLE } from '@/components/landing/styles'
import { cn } from '@/lib/utils'

const EMAIL = 'mraihank23@gmail.com'
const PHONE_DISPLAY = '0851-5642-8744'
const WHATSAPP_URL = 'https://wa.me/6285156428744'

export const metadata: Metadata = {
  title: 'Kontak & Bantuan – SaquIn',
  description: 'Hubungi tim SaquIn lewat email atau WhatsApp untuk bantuan akun, pembayaran, atau pertanyaan lain.',
}

const HELP_TOPICS = [
  { title: 'Lupa password', body: 'Sebutkan username-mu. Kami bantu reset setelah mencocokkan data pembayaran atau email.' },
  { title: 'Kendala pembayaran QRIS', body: 'Kirim bukti pembayaran atau kode order kalau ada — kami cek dan aktifkan aksesmu.' },
  { title: 'Pertanyaan lain', body: 'Fitur, split bill, install aplikasi di perangkat, atau kerja sama — tulis saja lewat kontak di atas.' },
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
            yang sama, jam 08.00–21.00 WIB.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <a
              href={`https://wa.me/6285156428744?text=${encodeURIComponent('Halo admin SaquIn, aku butuh bantuan:')}`}
              target="_blank"
              rel="noreferrer"
              className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <MessageCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm text-muted-foreground">WhatsApp</span>
                <span className="mt-0.5 block text-xl font-semibold tracking-tight">{PHONE_DISPLAY}</span>
                <span className="mt-2 block text-sm text-muted-foreground">Cara tercepat — ketuk untuk chat langsung.</span>
              </span>
            </a>

            <a
              href={`mailto:${EMAIL}?subject=${encodeURIComponent('Bantuan SaquIn')}`}
              className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/50"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Mail className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm text-muted-foreground">Email</span>
                <span className="mt-0.5 block break-all text-xl font-semibold tracking-tight">{EMAIL}</span>
                <span className="mt-2 block text-sm text-muted-foreground">Cocok untuk bukti pembayaran atau kendala akun.</span>
              </span>
            </a>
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
