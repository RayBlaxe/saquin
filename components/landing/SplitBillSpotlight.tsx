import { Check } from 'lucide-react'
import { PhoneShot } from '@/components/landing/PhoneShot'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { cn } from '@/lib/utils'

const STEPS = [
  { title: 'Foto struknya', description: 'Item dan harganya terbaca otomatis. Bisa juga kamu isi atau perbaiki sendiri.' },
  { title: 'Pilih siapa pesan apa', description: 'Ketuk nama di tiap item. Satu item boleh dibagi beberapa orang.' },
  { title: 'Kirim tagihannya', description: 'Rinciannya sudah jadi pesan WhatsApp atau email. Kamu tinggal kirim.' },
]

const BENEFITS = [
  'Pajak, service, dan diskon ikut terbagi sesuai pesanan',
  'Tandai siapa yang sudah lunas',
  'Porsimu bisa langsung dicatat ke transaksi',
]

export function SplitBillSpotlight() {
  return (
    <section id="split-bill" aria-labelledby="split-bill-title" className={cn(SECTION, 'bg-surface-2')}>
      <div className={cn(CONTAINER, 'grid items-center gap-12 lg:grid-cols-2 lg:gap-20')}>
        <div>
          <h2 id="split-bill-title" className={SECTION_TITLE}>
            Makan bareng, bayarnya adil
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4 max-w-prose')}>
            Kamu yang talangi, SaquIn yang hitung. Tidak perlu lagi buka kalkulator di meja makan.
          </p>

          <ol className="mt-10 space-y-7">
            {STEPS.map(({ title, description }, i) => (
              <li key={title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-hero text-sm font-semibold tabular-nums text-hero-accent"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
                  <p className="mt-1 max-w-md text-pretty text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ol>

          <ul className="mt-10 space-y-3 border-t border-border pt-7">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex gap-3 text-foreground">
                <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:order-first">
          <PhoneShot
            facing="right"
            src="/mockups/split-bill-phone.webp"
            alt="Layar Split Bill di HP: total patungan Rp 85.800, porsi Kamu, Budi, dan Ani, serta tombol kirim via WhatsApp dan email"
          />
        </div>
      </div>
    </section>
  )
}
