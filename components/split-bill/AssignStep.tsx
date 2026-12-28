'use client'

import { Check, Rows3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import {
  canSplitByPortion,
  getUnassignedCount,
  OWNER_ID,
  splitItemByPortion,
  type DraftItem,
  type SplitDraft,
} from './draft'
import { PersonAvatar } from './PersonShare'

interface Props {
  draft: SplitDraft
  onChange: (update: (draft: SplitDraft) => SplitDraft) => void
}

export function AssignStep({ draft, onChange }: Props) {
  const unassigned = getUnassignedCount(draft)

  const setItems = (update: (items: DraftItem[]) => DraftItem[]) =>
    onChange((prev) => ({ ...prev, items: update(prev.items) }))

  const assignAll = (ids: string[]) =>
    setItems((items) => items.map((item) => ({ ...item, assigned: ids })))

  function toggle(itemId: string, personId: string) {
    setItems((items) =>
      items.map((item) => {
        if (item.id !== itemId) return item
        const assigned = item.assigned.includes(personId)
          ? item.assigned.filter((id) => id !== personId)
          : [...item.assigned, personId]
        return { ...item, assigned }
      })
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold text-foreground">Siapa pesan apa?</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Tap nama di tiap item. Pilih lebih dari satu orang kalau dimakan bareng.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => assignAll(draft.people.map((p) => p.id))}
            className="h-11 rounded-lg shadow-none md:h-9"
          >
            Bagi rata semua
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => assignAll([OWNER_ID])}
            className="h-11 rounded-lg shadow-none md:h-9"
          >
            Semua ke Kamu
          </Button>
        </div>
      </div>

      <p
        role="status"
        className={cn(
          'flex items-center gap-1.5 text-sm font-medium',
          unassigned > 0 ? 'text-warning' : 'text-income'
        )}
      >
        {unassigned > 0 ? (
          `${unassigned} item belum dibagi`
        ) : (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            Semua item sudah dibagi
          </>
        )}
      </p>

      <ul className="flex flex-col gap-3">
        {draft.items.map((item) => {
          const count = item.assigned.length
          const price = Number(item.totalPrice)
          return (
            <li
              key={item.id}
              className={cn('rounded-xl border bg-card p-4', count === 0 ? 'border-warning/60' : 'border-border')}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-foreground">
                    {item.quantity !== '1' && item.quantity && (
                      <span className="tabular-nums text-muted-foreground">{item.quantity}× </span>
                    )}
                    {item.name}
                  </p>
                  <p className={cn('mt-0.5 text-xs tabular-nums', count === 0 ? 'font-medium text-warning' : 'text-muted-foreground')}>
                    {count === 0
                      ? 'Belum dibagi'
                      : count === 1
                        ? 'Ditanggung 1 orang'
                        : `Dibagi ${count}, sekitar ${formatRupiah(Math.round(price / count))} per orang`}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{formatRupiah(price)}</p>
              </div>

              <div role="group" aria-label={`Bagi ${item.name}`} className="mt-3 flex flex-wrap gap-2">
                {draft.people.map((person) => {
                  const selected = item.assigned.includes(person.id)
                  return (
                    <button
                      key={person.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(item.id, person.id)}
                      className={cn(
                        'inline-flex h-11 max-w-full items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-sm font-medium transition-colors',
                        selected
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border text-muted-foreground hover:bg-surface-2'
                      )}
                    >
                      <PersonAvatar
                        name={person.name}
                        className={cn('h-8 w-8', selected && 'bg-primary text-primary-foreground')}
                      />
                      <span className="truncate">{person.name}</span>
                    </button>
                  )
                })}
              </div>

              {canSplitByPortion(item) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setItems((items) =>
                      items.flatMap((other) => (other.id === item.id ? splitItemByPortion(item) : [other]))
                    )
                  }
                  className="-ml-2 mt-2 h-11 rounded-lg px-2 text-muted-foreground md:h-9"
                >
                  <Rows3 className="h-4 w-4" aria-hidden="true" />
                  Pisah jadi {item.quantity} porsi
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
