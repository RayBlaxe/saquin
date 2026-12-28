import type { ContactType } from '@/types'
import { formatDate, formatRupiah } from '@/lib/formatters'
import type { PersonShare } from '@/lib/splitBill'

export function isValidEmail(input: string): boolean {
  const email = input.trim()
  return email.length <= 254 && /^[\w.+-]+@[a-z\d-]+(\.[a-z\d-]+)*\.[a-z]{2,}$/i.test(email)
}

/** Digits in the 62xxx form wa.me expects, or null when it isn't an Indonesian number. */
export function normalizeWhatsApp(input: string): string | null {
  const trimmed = input.trim()
  if (/[a-z]/i.test(trimmed)) return null
  let digits = trimmed.replace(/\D/g, '')

  // "+81..." is a Japanese number, not an 08xx typed without its zero.
  if (!trimmed.startsWith('+')) {
    if (digits.startsWith('08')) digits = `62${digits.slice(1)}`
    else if (digits.startsWith('8')) digits = `62${digits}`
  }
  // "+62 0812..." keeps the domestic zero by mistake.
  if (digits.startsWith('620')) digits = `62${digits.slice(3)}`

  return digits.startsWith('62') && digits.length >= 10 && digits.length <= 15 ? digits : null
}

/** Anything with "@" has to be a valid email; everything else is a WhatsApp number. */
export function detectContactType(input: string): ContactType | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (trimmed.includes('@')) return isValidEmail(trimmed) ? 'email' : null
  return 'whatsapp'
}

export type ParsedContact =
  | { ok: true; contact: string | null; contact_type: ContactType | null }
  | { ok: false; error: string }

/** Validate and normalize the single "No. WhatsApp atau email" field. Empty is fine. */
export function parseContact(input: string): ParsedContact {
  const trimmed = input.trim()
  if (!trimmed) return { ok: true, contact: null, contact_type: null }

  const type = detectContactType(trimmed)
  if (type === 'email') return { ok: true, contact: trimmed.toLowerCase(), contact_type: 'email' }
  if (type === null) return { ok: false, error: 'Alamat email belum benar. Contoh: budi@gmail.com' }

  const number = normalizeWhatsApp(trimmed)
  if (!number) return { ok: false, error: 'Nomor WhatsApp belum benar. Contoh: 0812 3456 7890' }
  return { ok: true, contact: number, contact_type: 'whatsapp' }
}

/** "6281234567890" → "0812-3456-7890" */
export function formatWhatsAppNumber(number: string): string {
  return number.replace(/^62/, '0').replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3')
}

export function waLink(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}

export function mailtoLink(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** Label for the part of a person's share that isn't items. */
export function adjustmentLabel(adjustments: number): string {
  return adjustments < 0 ? 'Potongan diskon' : 'Pajak & layanan'
}

export interface SplitMessageInput {
  name: string
  merchant: string
  date: string | null
  share: Pick<PersonShare, 'items' | 'adjustments' | 'total'>
  billTotal: number
  participantCount: number
  /** Who to pay back; null when it is the person sending the message. */
  payerName: string | null
  /** Free text such as the account number to transfer to. */
  notes?: string | null
}

export function formatSplitSubject(merchant: string): string {
  return `Rincian patungan ${merchant}`
}

/** One person's bill as plain text. WhatsApp and email send exactly this. */
export function formatSplitMessage(input: SplitMessageInput): string {
  const { share, notes } = input
  const lines = [
    `Halo ${input.name} 👋`,
    `Ini rincian patungan ${input.merchant}${input.date ? ` (${formatDate(input.date)})` : ''}:`,
    '',
  ]
  for (const item of share.items) {
    const shared = item.sharedBy > 1 ? ` (dibagi ${item.sharedBy})` : ''
    lines.push(`${item.name}${shared} — ${formatRupiah(item.amount)}`)
  }
  if (share.adjustments !== 0) {
    lines.push(`${adjustmentLabel(share.adjustments)} — ${formatRupiah(share.adjustments)} (dialokasikan)`)
  }
  lines.push(
    '',
    `Total tagihanmu: ${formatRupiah(share.total)}`,
    `Total patungan: ${formatRupiah(input.billTotal)} (${input.participantCount} orang)`,
    '',
    `Transfer ke ${input.payerName ?? 'aku'} ya, makasih 🙏`
  )
  if (notes) lines.push(notes)
  lines.push('Dicatat pakai SaquIn')
  return lines.join('\n')
}
