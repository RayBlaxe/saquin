'use client'

import { useId, useState } from 'react'
import { Plus } from 'lucide-react'
import { CONTAINER, SECTION, SECTION_LEAD, SECTION_TITLE } from '@/components/landing/styles'
import { Collapse } from '@/components/shared/Collapse'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { SUPPORT_EMAIL } from '@/lib/support'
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
    answer: `Hubungi admin SaquIn lewat email ${SUPPORT_EMAIL}. Siapkan username dan email yang kamu pakai saat daftar/bayar supaya cepat kami bantu reset.`,
  },
]

interface FaqItemProps {
  question: string
  answer: string
  open: boolean
  onToggle: () => void
}

function FaqItem({ question, answer, open, onToggle }: FaqItemProps) {
  const id = useId()
  const buttonId = `${id}-button`
  const panelId = `${id}-panel`

  return (
    <div>
      <h3>
        <button
          type="button"
          id={buttonId}
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="group flex w-full cursor-pointer items-center justify-between gap-4 rounded-lg py-5 text-left text-base font-semibold text-foreground transition-colors duration-200 ease-out hover:text-primary active:text-primary/80 sm:text-lg"
        >
          {question}
          <Plus
            className={cn(
              'h-5 w-5 shrink-0 transition-[rotate,color] duration-[260ms] ease-out group-hover:text-primary',
              open ? 'rotate-45 text-primary' : 'text-muted-foreground'
            )}
            aria-hidden="true"
          />
        </button>
      </h3>
      <Collapse open={open} keepMounted id={panelId} role="region" aria-labelledby={buttonId}>
        <p className="max-w-prose text-pretty pb-6 pr-9 text-muted-foreground">{answer}</p>
      </Collapse>
    </div>
  )
}

export function FaqSection() {
  const [openQuestion, setOpenQuestion] = useState<string | null>(null)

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
            <FaqItem
              key={question}
              question={question}
              answer={answer}
              open={openQuestion === question}
              onToggle={() => setOpenQuestion((current) => (current === question ? null : question))}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
