import {
  Bot,
  ChartPie,
  FileChartColumn,
  Landmark,
  NotebookPen,
  ScanLine,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'

const FEATURES: { icon: LucideIcon; title: string; description: string }[] = [
  { icon: NotebookPen, title: 'Catat pemasukan & pengeluaran', description: 'Beberapa detik per transaksi' },
  { icon: ChartPie, title: 'Anggaran & metode 50/30/20', description: 'Tahu batas aman belanja tiap hari' },
  { icon: WalletCards, title: 'Semua dompet, bank & e-wallet', description: 'Saldo terkumpul di satu tempat' },
  { icon: Landmark, title: 'Aset & kekayaan bersih', description: 'Lihat hartamu setelah dikurangi utang' },
  { icon: Bot, title: 'AI Advisor', description: 'Tanya soal keuanganmu kapan saja' },
  { icon: ScanLine, title: 'Scan struk jadi transaksi', description: 'Foto struknya, langsung tercatat' },
  { icon: Users, title: 'Split Bill', description: 'Bagi tagihan, kirim lewat WhatsApp atau email' },
  { icon: FileChartColumn, title: 'Laporan & export', description: 'Rekap bulanan yang bisa kamu simpan' },
]

export function FeatureList({ className }: { className?: string }) {
  return (
    <section aria-labelledby="features-title" className={className}>
      <h1
        id="features-title"
        className="text-balance text-2xl font-semibold tracking-tight text-foreground lg:text-4xl"
      >
        Saku pintar, catatan rapi.
      </h1>
      <p className="mt-2 max-w-prose text-pretty text-sm text-muted-foreground lg:text-base">
        Satu paket untuk semua fitur. Tidak ada langganan bulanan.
      </p>
      <ul className="mt-6 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <li key={title} className="flex gap-3">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
