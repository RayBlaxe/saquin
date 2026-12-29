import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'

export interface FaqItem {
  question: string
  answer: string
}

/**
 * FAQ behind the FAQPage structured data. It has to say the same as the visible
 * FAQ in components/landing/FaqSection.tsx: change both together, or import this
 * list there.
 */
export const FAQ_ITEMS: FaqItem[] = [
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
    answer:
      'Hubungi admin SaquIn lewat email saquin@rapikan.id. Siapkan username dan email yang kamu pakai saat daftar/bayar supaya cepat kami bantu reset.',
  },
]
