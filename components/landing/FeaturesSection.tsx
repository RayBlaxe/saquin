import type { ReactNode } from 'react'
import {
  CalendarClock,
  ChartPie,
  FileChartColumn,
  Landmark,
  Laptop,
  PiggyBank,
  Smartphone,
  Tablet,
  Tags,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import { SplitDemo } from '@/components/landing/SplitDemo'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

const COSTS = [
  { when: 'Hari ini', amount: PLAN.price },
  { when: 'Bulan depan', amount: 0 },
  { when: 'Tahun depan', amount: 0 },
  { when: 'Seterusnya', amount: 0 },
]

const DEVICES: { icon: LucideIcon; label: string }[] = [
  { icon: Smartphone, label: 'HP' },
  { icon: Tablet, label: 'Tablet' },
  { icon: Laptop, label: 'Laptop' },
]

const MORE_FEATURES: { icon: LucideIcon; title: string; description: string; wide?: boolean }[] = [
  {
    icon: WalletCards,
    title: 'Semua bank & e-wallet Indonesia',
    description: '60+ pilihan siap pakai: bank nasional, bank daerah, e-wallet, paylater, kartu kredit, sampai uang tunai.',
    wide: true,
  },
  { icon: ChartPie, title: 'Anggaran & metode 50/30/20', description: 'Tahu batas aman belanja sebelum kebablasan.' },
  { icon: Landmark, title: 'Aset & kekayaan bersih', description: 'Lihat hartamu setelah dikurangi utang.' },
  { icon: PiggyBank, title: 'Target tabungan', description: 'Pasang tujuan, pantau seberapa dekat kamu.' },
  { icon: CalendarClock, title: 'Tagihan rutin', description: 'Listrik, internet, langganan, semua di satu daftar.' },
  { icon: FileChartColumn, title: 'Laporan & export', description: 'Simpan catatanmu ke PDF, Excel, atau CSV.' },
  { icon: Tags, title: 'Kategori custom', description: 'Bikin kategori yang cocok dengan kebiasaanmu.' },
]

interface TileProps {
  title: string
  description: string
  className?: string
  descriptionClassName?: string
  children: ReactNode
}

function Tile({ title, description, className, descriptionClassName, children }: TileProps) {
  return (
    <li className={cn('flex flex-col rounded-2xl border border-border bg-card p-5 sm:p-7', className)}>
      <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h3>
      <p className={cn('mt-2 max-w-prose text-pretty text-sm text-muted-foreground sm:text-base', descriptionClassName)}>
        {description}
      </p>
      <div className="mt-6 flex flex-1 flex-col justify-end">{children}</div>
    </li>
  )
}

export function FeaturesSection() {
  return (
    <section id="fitur" aria-labelledby="fitur-title" className={SECTION}>
      <div className={CONTAINER}>
        <div className="max-w-2xl">
          <h2 id="fitur-title" className={SECTION_TITLE}>
            Semua urusan uangmu, beres di satu tempat
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4')}>
            Dari jajan kopi sampai patungan makan malam, tercatat rapi tanpa bikin repot.
          </p>
        </div>

        <ul className="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-12">
          <Tile
            title="Bayar sekali seumur hidup"
            description={`Cukup ${formatRupiah(PLAN.price)} dari harga normal ${formatRupiah(PLAN.priceNormal)}. Semua fitur terbuka, tanpa langganan bulanan.`}
            className="border-transparent bg-hero text-hero-foreground lg:col-span-5"
            descriptionClassName="text-hero-muted"
          >
            <dl>
              {COSTS.map(({ when, amount }) => (
                <div
                  key={when}
                  className="flex items-baseline justify-between gap-4 border-t border-dashed border-hero-foreground/20 py-3 last:pb-0"
                >
                  <dt className="text-sm text-hero-muted">{when}</dt>
                  <dd
                    className={cn(
                      'font-semibold tabular-nums tracking-tight',
                      amount > 0 ? 'text-3xl text-hero-accent' : 'text-lg'
                    )}
                  >
                    {formatRupiah(amount)}
                  </dd>
                </div>
              ))}
            </dl>
          </Tile>

          <Tile
            title="Split Bill tanpa ribut hitungan"
            description="Foto struknya, pilih pesanan tiap orang, lalu kirim tagihan lewat WhatsApp atau email. Coba ketuk nama di bawah ini."
            className="lg:col-span-7"
          >
            <SplitDemo />
          </Tile>

          <Tile
            title="AI yang paham kondisi keuanganmu"
            description="AI Advisor menjawab dari catatanmu sendiri, bukan tips umum. Bisa juga mencatat transaksi lewat chat dan membaca struk."
            className="lg:col-span-7"
          >
            <div role="group" aria-label="Contoh percakapan dengan AI Advisor" className="space-y-3 text-sm">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground">
                Bulan ini boros di mana?
              </p>
              <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-surface-2 px-4 py-2.5 text-foreground">
                Paling banyak di Makanan & Minuman, naik 32% dari bulan lalu.
              </p>
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-primary-foreground">
                Catat kopi 25 ribu pakai GoPay
              </p>
              <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-surface-2 px-4 py-2.5 text-foreground">
                Siap: kopi, {formatRupiah(25000)}, dari GoPay. Simpan?
              </p>
            </div>
          </Tile>

          <Tile
            title="Pasang di perangkat mana pun"
            description="Install langsung dari browser ke home screen iPhone, Android, tablet, atau laptop. Tampilannya nyaman di semua ukuran layar."
            className="lg:col-span-5"
          >
            <ul className="grid grid-cols-3 items-end border-t border-border pt-6">
              {DEVICES.map(({ icon: Icon, label }) => (
                <li key={label} className="flex flex-col items-center gap-3 text-sm font-medium text-foreground">
                  <Icon className="h-12 w-12 text-primary" strokeWidth={1.25} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </Tile>
        </ul>

        <h3 className="mt-16 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Yang juga kamu dapat
        </h3>
        <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {MORE_FEATURES.map(({ icon: Icon, title, description, wide }) => (
            <li key={title} className={cn(wide && 'sm:col-span-2')}>
              <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              <h4 className="mt-3 font-semibold text-foreground">{title}</h4>
              <p className="mt-1 max-w-md text-pretty text-sm text-muted-foreground">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
