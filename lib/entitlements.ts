import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } from '@/lib/supabase/config'

// Server only: reads with the service role key. Minimal version for the split
// bill routes; the billing phase owns the full module (granting included).

export interface EntitlementRow {
  user_id: string
  plan: string
  purchase_type: 'lifetime' | 'monthly' | 'trial' | 'grant'
  expires_at: string | null
}

/** The user's active entitlement, or null when there is none or it has expired. */
export async function getEntitlement(userId: string): Promise<EntitlementRow | null> {
  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await admin
    .from('entitlements')
    .select('user_id, plan, purchase_type, expires_at')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error

  const row = data as EntitlementRow | null
  if (!row) return null
  return row.expires_at === null || Date.parse(row.expires_at) > Date.now() ? row : null
}

export async function hasActiveEntitlement(userId: string): Promise<boolean> {
  return (await getEntitlement(userId)) !== null
}

/** null when access is active, otherwise the response to return from the route. */
export async function requireEntitlement(userId: string): Promise<NextResponse | null> {
  try {
    if (await hasActiveEntitlement(userId)) return null
  } catch (error) {
    // Fail closed, but don't tell a paying user that they haven't paid.
    console.error('[entitlements]', error)
    return NextResponse.json(
      { error: 'Status akses gagal dicek. Coba lagi beberapa saat.' },
      { status: 503 }
    )
  }
  return NextResponse.json(
    { error: 'Akses belum aktif. Selesaikan pembayaran dulu.' },
    { status: 403 }
  )
}
