'use client'

import { FIELD_CLASS, FormField } from '@/components/shared/FormDialog'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { OWNER_ID, splitDraft, type SplitDraft } from './draft'
import { PersonAvatar, ShareBreakdown } from './PersonShare'

interface Props {
  draft: SplitDraft
  onChange: (update: (draft: SplitDraft) => SplitDraft) => void
}

export function SummaryStep({ draft, onChange }: Props) {
  const { perParticipant, totalAssigned } = splitDraft(draft)
  const ownerTotal = perParticipant.find((p) => p.participantId === OWNER_ID)?.total ?? 0
  const payer = draft.people.find((p) => p.id === draft.payerId)
  const ownerPays = draft.payerId === OWNER_ID

  return (
    <div className="flex flex-col gap-4">
      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <FormField label="Siapa yang bayar duluan?">
          <select
            value={draft.payerId}
            onChange={(e) => onChange((prev) => ({ ...prev, payerId: e.target.value }))}
            className={FIELD_CLASS}
          >
            {draft.people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </FormField>
        <p className="text-sm text-muted-foreground">
          {ownerPays ? 'Kamu menalangi ' : 'Kamu berutang '}
          <span className="font-semibold tabular-nums text-foreground">
            {formatRupiah(ownerPays ? totalAssigned - ownerTotal : ownerTotal)}
          </span>
          {ownerPays ? ' untuk teman-teman' : ` ke ${payer?.name ?? ''}`}
        </p>
        <FormField label="Info transfer (opsional)" hint="Ikut terkirim di pesan tagihan">
          <textarea
            value={draft.notes}
            maxLength={300}
            rows={2}
            onChange={(e) => onChange((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Mis. BCA 1234567890 a.n. Sari"
            className={cn(FIELD_CLASS, 'h-auto resize-none py-2.5')}
          />
        </FormField>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <h2 className="px-4 pt-4 text-base font-semibold text-foreground md:px-5">Porsi tiap orang</h2>
        <ul className="divide-y divide-border">
          {draft.people.map((person, i) => (
            <li key={person.id} className="px-4 py-3 md:px-5">
              <div className="flex items-center gap-3">
                <PersonAvatar name={person.name} />
                <p className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {person.name}
                  {person.id === draft.payerId && (
                    <span className="font-normal text-muted-foreground"> · menalangi</span>
                  )}
                </p>
                <p className="shrink-0 text-base font-semibold tabular-nums text-foreground">
                  {formatRupiah(perParticipant[i].total)}
                </p>
              </div>
              <div className="pl-12">
                <ShareBreakdown share={perParticipant[i]} />
              </div>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-3 border-t border-border px-4 py-4 text-sm md:px-5">
          <span className="text-muted-foreground">Total</span>
          <span className="font-semibold tabular-nums text-foreground">{formatRupiah(totalAssigned)}</span>
        </p>
      </section>
    </div>
  )
}
