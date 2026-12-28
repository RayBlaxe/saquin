'use client'

import { useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { CheckCircle2, Copy, Loader2, Mail, MessageCircle, Trash2 } from 'lucide-react'
import { PersonAvatar, ShareBreakdown } from '@/components/split-bill/PersonShare'
import { RecordShareCard } from '@/components/split-bill/RecordShareCard'
import { SendAllPanel } from '@/components/split-bill/SendAllPanel'
import { copyText, SendBillButton } from '@/components/split-bill/SendBillButton'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorBanner, ListSkeleton } from '@/components/shared/StateFeedback'
import { StatRow } from '@/components/shared/StatRow'
import { Button } from '@/components/ui/button'
import { showToast } from '@/components/ui/toast'
import { useConfirmDelete } from '@/components/wallets/useConfirmDelete'
import { splitBillRequest, useSplitBill } from '@/hooks/useSplitBills'
import { formatWhatsAppNumber } from '@/lib/contacts'
import { friendlyTransactionError } from '@/lib/errorMessages'
import { formatDate, formatRupiah, formatRupiahCompact } from '@/lib/formatters'
import { buildSplitPeople, formatGroupSummary, splitBillName, type SplitPerson } from '@/lib/splitBillView'
import { cn } from '@/lib/utils'

const sumTotals = (people: SplitPerson[]) => people.reduce((sum, p) => sum + p.share.total, 0)

export default function SplitBillDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { detail, loading, error, refetch, setPaid } = useSplitBill(id)
  const { requestDelete, confirmDialog } = useConfirmDelete()
  const [busyId, setBusyId] = useState<string | null>(null)

  const people = useMemo(() => (detail ? buildSplitPeople(detail) : []), [detail])

  if (!detail) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Split bill" backHref="/split-bill" backLabel="Kembali ke daftar split bill" />
        {loading ? (
          <ListSkeleton rows={4} label="Memuat split bill" />
        ) : (
          <ErrorBanner title="Gagal memuat split bill" message={error ?? ''} onRetry={refetch} />
        )}
      </div>
    )
  }

  const { bill } = detail
  const name = splitBillName(bill)
  const owner = people.find((p) => p.participant.is_owner)
  const payer = people.find((p) => p.isPayer)
  const ownerTotal = owner?.share.total ?? 0
  const debtors = people.filter((p) => p.owes)
  const paidDebtors = debtors.filter((p) => p.participant.paid)
  const toSend = debtors.filter((p) => p.message && !p.participant.paid)
  const outstanding = sumTotals(debtors) - sumTotals(paidDebtors)
  const summary = formatGroupSummary(bill, people)

  async function handleTogglePaid(person: SplitPerson) {
    const { id: participantId, paid } = person.participant
    setBusyId(participantId)
    try {
      await setPaid(participantId, !paid)
    } catch (err) {
      showToast(friendlyTransactionError(err, 'Status gagal diubah. Coba lagi.'), 'error')
    } finally {
      setBusyId(null)
    }
  }

  function handleDelete() {
    requestDelete({
      title: `Hapus ${name}?`,
      description: bill.recorded_transaction_id
        ? 'Rincian dan status bayar teman-teman akan hilang. Transaksi yang sudah tercatat tidak berubah.'
        : 'Rincian dan status bayar teman-teman akan hilang. Tindakan ini tidak bisa dibatalkan.',
      successMessage: 'Split bill dihapus',
      run: async () => {
        await splitBillRequest(`/api/split-bill/${id}`, 'DELETE')
        router.replace('/split-bill')
      },
    })
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={<span className="break-words">{name}</span>}
        description={`${bill.receipt_date ? `${formatDate(bill.receipt_date)} · ` : ''}${people.length} orang`}
        backHref="/split-bill"
        backLabel="Kembali ke daftar split bill"
      />

      {error && <ErrorBanner title="Gagal memperbarui" message={error} onRetry={refetch} />}

      <section aria-label="Ringkasan" className="rounded-xl bg-hero p-4 text-hero-foreground md:p-5">
        <p className="text-sm text-hero-muted">Total patungan</p>
        <p className="mt-1 text-[32px] font-semibold leading-tight tracking-tight tabular-nums text-hero-accent sm:text-[40px]">
          {formatRupiah(bill.total)}
        </p>
        <p className="mt-2 text-sm text-hero-muted">
          {payer?.participant.is_owner !== false
            ? `Kamu menalangi ${formatRupiah(sumTotals(debtors))}`
            : owner?.participant.paid
              ? `Utang kamu ke ${payer.participant.name} sudah lunas`
              : `Kamu berutang ${formatRupiah(ownerTotal)} ke ${payer.participant.name}`}
        </p>
        <StatRow
          tone="hero"
          className="mt-6 border-t border-hero-foreground/15 pt-4"
          items={[
            { label: 'Porsi kamu', value: formatRupiahCompact(ownerTotal) },
            { label: 'Lunas', value: `${paidDebtors.length}/${debtors.length} orang` },
            {
              label: 'Belum dibayar',
              value: formatRupiahCompact(outstanding),
              valueClassName: outstanding > 0 ? 'text-hero-warning' : undefined,
            },
          ]}
        />
      </section>

      {toSend.length > 0 ? (
        <SendAllPanel billId={id} billName={name} people={toSend} summary={summary} />
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => void copyText(summary, 'Ringkasan disalin')}
          className="h-11 rounded-lg shadow-none"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          Salin semua ringkasan
        </Button>
      )}

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <h2 className="px-4 pb-1 pt-4 text-base font-semibold text-foreground md:px-5">Porsi tiap orang</h2>
        <ul className="divide-y divide-border">
          {people.map((person) => {
            const { participant, share, isPayer, owes } = person
            const busy = busyId === participant.id
            const ContactIcon = participant.contact_type === 'email' ? Mail : MessageCircle
            return (
              <li key={participant.id} className="px-4 py-4 md:px-5">
                <div className="flex items-start gap-3">
                  <PersonAvatar name={participant.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{participant.name}</p>
                    {participant.contact && (
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ContactIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {participant.contact_type === 'whatsapp'
                            ? formatWhatsAppNumber(participant.contact)
                            : participant.contact}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-base font-semibold tabular-nums text-foreground">{formatRupiah(share.total)}</p>
                    <p
                      className={cn(
                        'text-xs font-medium',
                        !owes ? 'text-muted-foreground' : participant.paid ? 'text-income' : 'text-warning'
                      )}
                    >
                      {isPayer ? 'Menalangi' : !owes ? 'Tidak ada tagihan' : participant.paid ? 'Lunas' : 'Belum lunas'}
                    </p>
                  </div>
                </div>

                <div className="pl-12">
                  <ShareBreakdown share={share} />
                </div>

                {owes && (
                  <div className="mt-2 flex gap-2">
                    {!participant.paid && <SendBillButton billId={id} billName={name} person={person} />}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void handleTogglePaid(person)}
                      className="h-11 flex-1 rounded-lg px-3 shadow-none"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        !participant.paid && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      )}
                      {participant.paid ? 'Batalkan lunas' : 'Tandai lunas'}
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <RecordShareCard
        billId={id}
        amount={ownerTotal}
        recorded={bill.recorded_transaction_id !== null}
        ownerIsPayer={owner?.isPayer ?? true}
        onRecorded={refetch}
      />

      <Button
        type="button"
        variant="ghost"
        onClick={handleDelete}
        className="h-11 self-center rounded-lg text-expense hover:text-expense"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        Hapus split bill
      </Button>

      {confirmDialog}
    </div>
  )
}
