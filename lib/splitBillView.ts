import { formatSplitMessage } from '@/lib/contacts'
import { formatDate, formatRupiah } from '@/lib/formatters'
import { computeSplit, type PersonShare } from '@/lib/splitBill'
import type { SplitBill, SplitBillDetail, SplitBillParticipant } from '@/types'

export interface SplitPerson {
  participant: SplitBillParticipant
  share: PersonShare
  isPayer: boolean
  /** Has something to pay back to the payer, whether or not it's settled. */
  owes: boolean
  /** The bill to send them. null for the owner, the payer and anyone owing nothing. */
  message: string | null
}

export function splitBillName(bill: Pick<SplitBill, 'merchant_name' | 'title'>): string {
  return bill.merchant_name || bill.title
}

/** Everyone's share in one message, for the group chat. Written from the owner's side ("Aku"). */
export function formatGroupSummary(bill: SplitBill, people: SplitPerson[]): string {
  const payer = people.find((p) => p.isPayer)?.participant
  const lines = [
    `Rincian patungan ${splitBillName(bill)}${bill.receipt_date ? ` (${formatDate(bill.receipt_date)})` : ''}`,
    `Total: ${formatRupiah(bill.total)} (${people.length} orang)`,
    '',
    ...people.map(({ participant, share, isPayer, owes }) => {
      const status = isPayer ? ' (menalangi)' : owes && participant.paid ? ' (lunas)' : ''
      return `${participant.is_owner ? 'Aku' : participant.name} — ${formatRupiah(share.total)}${status}`
    }),
    '',
  ]
  if (people.some((p) => p.owes && !p.participant.paid)) {
    lines.push(`Transfer ke ${!payer || payer.is_owner ? 'aku' : payer.name} ya, makasih 🙏`)
    if (bill.notes) lines.push(bill.notes)
  }
  lines.push('Dicatat pakai SaquIn')
  return lines.join('\n')
}

/**
 * A saved bill as people with amounts and messages. The detail page and the
 * email route both use it, so WhatsApp, email and screen always match.
 */
export function buildSplitPeople({ bill, participants, items, shares }: SplitBillDetail): SplitPerson[] {
  const { perParticipant } = computeSplit(bill, participants, items, shares)
  const payer = participants.find((p) => p.id === bill.payer_participant_id)
  const payerName = !payer || payer.is_owner ? null : payer.name

  return participants.map((participant, i) => {
    const share = perParticipant[i]
    const isPayer = payer ? participant.id === payer.id : participant.is_owner
    const owes = !isPayer && share.total > 0
    return {
      participant,
      share,
      isPayer,
      owes,
      message:
        owes && !participant.is_owner
          ? formatSplitMessage({
              name: participant.name,
              merchant: splitBillName(bill),
              date: bill.receipt_date,
              share,
              billTotal: bill.total,
              participantCount: participants.length,
              payerName,
              notes: bill.notes,
            })
          : null,
    }
  })
}
