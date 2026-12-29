'use client'

import { useState } from 'react'
import { formatRupiah } from '@/lib/formatters'
import { computeSplit } from '@/lib/splitBill'
import { cn } from '@/lib/utils'

const PEOPLE = [
  { id: 'kamu', name: 'Kamu' },
  { id: 'budi', name: 'Budi' },
  { id: 'ani', name: 'Ani' },
]
const ITEMS = [
  { id: 'nasi', name: 'Nasi goreng', total_price: 28000 },
  { id: 'sate', name: 'Sate ayam', total_price: 40000 },
  { id: 'teh', name: 'Es teh manis', total_price: 10000 },
]
const TAX = 7800
const TOTAL = ITEMS.reduce((sum, item) => sum + item.total_price, TAX)

const INITIAL_SHARES = [
  { item_id: 'nasi', participant_id: 'kamu' },
  { item_id: 'sate', participant_id: 'budi' },
  { item_id: 'sate', participant_id: 'ani' },
  { item_id: 'teh', participant_id: 'ani' },
]

/** A small working split bill, on the same maths as the real feature. */
export function SplitDemo() {
  const [shares, setShares] = useState(INITIAL_SHARES)
  const split = computeSplit({ total: TOTAL }, PEOPLE, ITEMS, shares)

  const isAssigned = (itemId: string, personId: string) =>
    shares.some((s) => s.item_id === itemId && s.participant_id === personId)

  const toggle = (itemId: string, personId: string) =>
    setShares((current) => {
      const rest = current.filter((s) => s.item_id !== itemId || s.participant_id !== personId)
      return rest.length < current.length ? rest : [...current, { item_id: itemId, participant_id: personId }]
    })

  return (
    <div>
      <ul className="divide-y divide-border border-y border-border">
        {ITEMS.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex justify-between gap-3 text-sm sm:block">
              <span className="font-medium text-foreground">{item.name}</span>
              <span className="tabular-nums text-muted-foreground sm:block">{formatRupiah(item.total_price)}</span>
            </p>
            <div role="group" aria-label={`Yang pesan ${item.name}`} className="flex gap-1.5">
              {PEOPLE.map((person) => {
                const active = isAssigned(item.id, person.id)
                return (
                  <button
                    key={person.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(item.id, person.id)}
                    className={cn(
                      'h-10 flex-1 rounded-lg border px-3.5 text-sm font-medium transition-colors sm:flex-none',
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                    )}
                  >
                    {person.name}
                  </button>
                )
              })}
            </div>
          </li>
        ))}
      </ul>

      <dl className="mt-4 grid grid-cols-3 gap-3">
        {split.perParticipant.map((share, i) => (
          <div key={share.participantId}>
            <dt className="text-sm text-muted-foreground">{PEOPLE[i].name}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums tracking-tight text-foreground sm:text-lg">
              {formatRupiah(share.total)}
            </dd>
          </div>
        ))}
      </dl>
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {split.difference > 0
          ? `Masih ada ${formatRupiah(split.difference)} yang belum dibagi.`
          : `Total ${formatRupiah(TOTAL)}, sudah termasuk pajak ${formatRupiah(TAX)}.`}
      </p>
    </div>
  )
}
