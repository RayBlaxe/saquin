/** Who may use the app. Server only: reads and writes with the service role. */

import { NextResponse } from 'next/server'
import { PLAN, isEntitlementActive, type EntitlementRow } from '@/lib/billing'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

/** The user's entitlement, active or not. Throws when it can't be read. */
export async function getEntitlement(userId: string): Promise<EntitlementRow | null> {
  const { data, error } = await getSupabaseAdmin()
    .from('entitlements')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(`Failed to read entitlement: ${error.message}`)
  return data as EntitlementRow | null
}

export async function hasActiveEntitlement(userId: string): Promise<boolean> {
  return isEntitlementActive(await getEntitlement(userId))
}

interface GrantOptions {
  userId: string
  orderId: string | null
  source?: EntitlementRow['source']
  note?: string
}

/**
 * Give lifetime access. Safe to repeat. Access that already never ends is left
 * as it is; access with an end date (a trial, say) is upgraded, because the
 * user would otherwise pay and still be locked out once it ends.
 */
export async function grantLifetimeEntitlement({ userId, orderId, source = 'purchase', note }: GrantOptions) {
  const admin = getSupabaseAdmin()
  const lifetime = {
    plan: PLAN.id,
    purchase_type: 'lifetime',
    source,
    order_id: orderId,
    granted_at: new Date().toISOString(),
    expires_at: null,
    note: note ?? null,
  }

  const { error: insertError } = await admin
    .from('entitlements')
    .upsert({ user_id: userId, ...lifetime }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (insertError) throw new Error(`Failed to grant entitlement: ${insertError.message}`)

  const { error: upgradeError } = await admin
    .from('entitlements')
    .update(lifetime)
    .eq('user_id', userId)
    .not('expires_at', 'is', null)
  if (upgradeError) throw new Error(`Failed to upgrade entitlement: ${upgradeError.message}`)
}

/** Gate for feature routes: null when the user may continue, otherwise the response to return. */
export async function requireEntitlement(userId: string): Promise<NextResponse | null> {
  try {
    if (await hasActiveEntitlement(userId)) return null
  } catch (error) {
    console.error('[entitlements]', error)
    return NextResponse.json({ error: 'Gagal memeriksa akses kamu. Coba lagi sebentar lagi.' }, { status: 503 })
  }
  return NextResponse.json({ error: 'Akses belum aktif. Selesaikan pembayaran dulu.' }, { status: 403 })
}
