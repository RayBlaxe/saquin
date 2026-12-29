'use client'

import { useId, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Collapse } from '@/components/shared/Collapse'
import { adjustmentLabel } from '@/lib/contacts'
import { formatRupiah } from '@/lib/formatters'
import type { PersonShare } from '@/lib/splitBill'
import { cn } from '@/lib/utils'

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/)
  const letters = words.length > 1 ? [words[0], words[1]].map((w) => Array.from(w)[0]) : Array.from(words[0]).slice(0, 2)
  return letters.join('').toUpperCase()
}

export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-foreground',
        className
      )}
    >
      {getInitials(name)}
    </span>
  )
}

/** Collapsed list of what makes up one person's total. */
export function ShareBreakdown({ share }: { share: PersonShare }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  if (share.items.length === 0 && share.adjustments === 0) {
    return <p className="text-xs text-muted-foreground">Tidak ikut item apa pun</p>
  }
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-medium text-muted-foreground transition-colors duration-200 ease-out hover:text-foreground md:min-h-9"
      >
        <ChevronRight
          className={cn('h-4 w-4 transition-transform duration-200 ease-out', open && 'rotate-90')}
          aria-hidden="true"
        />
        Rincian {share.items.length} item
      </button>
      <Collapse open={open} id={panelId}>
        <ul className="space-y-1.5 pb-1 text-sm">
          {share.items.map((item) => (
            <li key={item.itemId} className="flex justify-between gap-3">
              <span className="min-w-0 break-words text-foreground">
                {item.name}
                {item.sharedBy > 1 && <span className="text-muted-foreground"> · dibagi {item.sharedBy}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-foreground">{formatRupiah(item.amount)}</span>
            </li>
          ))}
          {share.adjustments !== 0 && (
            <li className="flex justify-between gap-3 text-muted-foreground">
              <span>{adjustmentLabel(share.adjustments)}</span>
              <span className="shrink-0 tabular-nums">{formatRupiah(share.adjustments)}</span>
            </li>
          )}
        </ul>
      </Collapse>
    </div>
  )
}
