import { MessageCircleQuestion, NotebookPen, ScanLine, type LucideIcon } from 'lucide-react'
import { PhoneShot } from '@/components/landing/PhoneShot'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { cn } from '@/lib/utils'

const POINTS: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: MessageCircleQuestion,
    title: 'Tanya pakai bahasa sehari-hari',
    description: '“Bulan ini boros di mana?” Jawabannya diambil dari transaksi, anggaran, dan dompetmu.',
  },
  {
    icon: NotebookPen,
    title: 'Catat transaksi lewat chat',
    description: 'Tulis “makan siang 35 ribu pakai OVO”, cek sebentar, lalu simpan.',
  },
  {
    icon: ScanLine,
    title: 'Scan struk jadi transaksi',
    description: 'Foto struknya, nominal dan tempatnya terisi otomatis. Kamu tinggal pastikan sudah benar.',
  },
]

export function AdvisorSpotlight() {
  return (
    <section aria-labelledby="advisor-title" className={SECTION}>
      <div className={cn(CONTAINER, 'grid items-center gap-12 lg:grid-cols-2 lg:gap-20')}>
        <div>
          <h2 id="advisor-title" className={SECTION_TITLE}>
            Uangmu ke mana? Tanya saja
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4 max-w-prose')}>
            AI Advisor membaca catatanmu, lalu menjelaskan kondisinya dengan bahasa yang gampang dimengerti.
          </p>
          <ul className="mt-10 space-y-7">
            {POINTS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-4">
                <Icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="text-lg font-semibold tracking-tight text-foreground">{title}</h3>
                  <p className="mt-1 max-w-md text-pretty text-muted-foreground">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <PhoneShot
          facing="left"
          src="/mockups/ai-advisor-phone.webp"
          alt="Chat AI Advisor di HP: pertanyaan “Bulan ini aku boros di mana?” dijawab dengan saran batas belanja harian"
        />
      </div>
    </section>
  )
}
