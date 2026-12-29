import { Plus } from 'lucide-react'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

const QUESTIONS = [
  {
    question: 'Harus bayar tiap bulan?',
    answer: `Tidak. Selama promo masih berjalan, kamu cukup bayar ${formatRupiah(PLAN.price)} (harga normal ${formatRupiah(PLAN.priceNormal)}) satu kali, lalu semua fitur bisa dipakai selamanya — tanpa tagihan bulanan.`,
  },
  {
    question: 'Bagaimana cara bayarnya?',
    answer:
      'Daftar dulu, lalu kamu akan diarahkan ke halaman aktivasi berisi kode QRIS. Scan pakai GoPay, OVO, DANA, ShopeePay, atau m-banking apa pun.',
  },
  {
    question: 'Bisa dipasang di HP dan laptop?',
    answer:
      'Bisa. SaquIn adalah aplikasi web yang bisa di-install langsung dari browser di iPhone, Android, tablet, dan laptop, tanpa lewat toko aplikasi.',
  },
  {
    question: 'Data keuanganku aman?',
    answer:
      'Data tiap akun dipisahkan di tingkat database, jadi pengguna lain tidak bisa membuka catatanmu. AI Advisor dan scan struk mengirim teks/struk yang kamu minta ke Google Gemini hanya untuk memproses permintaanmu; tidak dipakai untuk iklan ataupun dibagikan ke pihak lain.',
  },
  {
    question: 'Bisa untuk patungan bareng teman?',
    answer:
      'Bisa. Split Bill menghitung porsi tiap orang, lalu kamu kirim tagihannya lewat WhatsApp atau email. Temanmu tidak perlu punya akun SaquIn.',
  },
  {
    question: 'Kalau lupa password?',
    answer: 'Hubungi admin SaquIn lewat email mraihank23@gmail.com atau WhatsApp 0851-5642-8744. Siapkan username dan email yang kamu pakai saat daftar/bayar supaya cepat kami bantu reset.',
  },
]

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={SECTION}>
      <div className={cn(CONTAINER, 'grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20')}>
        <div>
          <h2 id="faq-title" className={SECTION_TITLE}>
            Yang sering ditanyakan
          </h2>
          <p className={cn(SECTION_LEAD, 'mt-4')}>Jawaban singkat sebelum kamu daftar.</p>
        </div>

        <div className="divide-y divide-border border-y border-border">
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 [&::-webkit-details-marker]:hidden">
                <h3 className="text-base font-semibold text-foreground sm:text-lg">{question}</h3>
                <Plus
                  className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-prose text-pretty pb-6 pr-9 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
