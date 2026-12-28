'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck, ChevronRight } from 'lucide-react'
import { PLAN, isEntitlementActive, type EntitlementRow } from '@/lib/billing'
import { formatTimestampDate } from '@/lib/formatters'
import { getSupabaseClient } from '@/lib/supabase/client'

type Entitlement = Pick<EntitlementRow, 'expires_at'>

/** The user's plan on the profile page, linking to /billing. */
export function PlanStatusCard({ userId }: { userId: string | undefined }) {
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    getSupabaseClient()
      .from('entitlements')
      .select('expires_at')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }: { data: Entitlement | null }) => {
        if (!cancelled) setEntitlement(data)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const active = isEntitlementActive(entitlement)
  // While loading, or when the check fails, claim nothing about the status.
  const description = !active
    ? 'Lihat status dan riwayat pembayaran'
    : entitlement?.expires_at
      ? `Berlaku sampai ${formatTimestampDate(entitlement.expires_at)}`
      : 'Akses selamanya'

  return (
    <Link
      href="/billing"
      className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-4 transition-colors hover:bg-surface-2 md:px-5"
    >
      <BadgeCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-foreground">Paket {PLAN.name}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      {active && <span className="shrink-0 text-xs font-semibold text-income">Aktif</span>}
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}
