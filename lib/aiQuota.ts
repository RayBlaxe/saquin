/** Daily cap on AI use per user. Server only: counts with the service role. */

import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

type AiQuotaKind = 'advisor' | 'chat' | 'scan' | 'split_scan'

/**
 * Count one use of `kind` today (WIB). Null when the user may continue, otherwise
 * the 429 to return. A quota that can't be checked never blocks the user.
 */
export async function enforceAiQuota(
  userId: string,
  kind: AiQuotaKind,
  limit = 80
): Promise<NextResponse | null> {
  try {
    const { data: allowed, error } = await getSupabaseAdmin().rpc('consume_ai_quota', {
      p_user_id: userId,
      p_kind: kind,
      p_limit: limit,
    })
    if (error) throw new Error(error.message)
    if (allowed !== false) return null
  } catch (error) {
    console.error('[ai-quota]', kind, error)
    return null
  }
  return NextResponse.json({ error: 'Kuota AI harian kamu sudah habis. Coba lagi besok ya.' }, { status: 429 })
}
