'use client'

import { useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/formatters'
import type { SplitPerson } from '@/lib/splitBillView'
import { copyText, SendBillButton } from './SendBillButton'

interface Props {
  billId: string
  billName: string
  /** People who still have to pay, in sending order. */
  people: SplitPerson[]
  summary: string
}

/** Work through everyone who hasn't paid. The ticks are a memory aid and aren't saved. */
export function SendAllPanel({ billId, billName, people, summary }: Props) {
  const [sentIds, setSentIds] = useState<string[]>([])
  const sentCount = people.filter((p) => sentIds.includes(p.participant.id)).length

  const markSent = (id: string, sent: boolean) =>
    setSentIds((prev) => (sent ? [...new Set([...prev, id])] : prev.filter((other) => other !== id)))

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 px-4 pt-4 md:px-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Kirim ke semua</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Kirim satu per satu, centangnya otomatis</p>
        </div>
        <p className="shrink-0 text-sm font-medium tabular-nums text-muted-foreground">
          {sentCount}/{people.length}
        </p>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {people.map((person) => {
          const { id, name } = person.participant
          return (
            <li key={id} className="flex items-center gap-2 px-4 py-2 md:px-5">
              <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={sentIds.includes(id)}
                  onChange={(e) => markSent(id, e.target.checked)}
                  aria-label={`Sudah dikirim ke ${name}`}
                  className="h-5 w-5 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">{name}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">
                    {formatRupiah(person.share.total)}
                  </span>
                </span>
              </label>
              <SendBillButton
                billId={billId}
                billName={billName}
                person={person}
                compact
                onSent={() => markSent(id, true)}
              />
            </li>
          )
        })}
      </ul>
      <div className="border-t border-border p-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => void copyText(summary, 'Ringkasan disalin')}
          className="h-11 w-full rounded-lg"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          Salin semua ringkasan
        </Button>
      </div>
    </section>
  )
}
