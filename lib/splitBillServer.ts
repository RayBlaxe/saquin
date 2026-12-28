import { NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { requireEntitlement } from '@/lib/entitlements'
import { getSupabaseServer } from '@/lib/supabase/server'
import type { SplitBill, SplitBillDetail, SplitBillItem, SplitBillParticipant, SplitBillShare } from '@/types'

type ServerClient = Awaited<ReturnType<typeof getSupabaseServer>>

type Access =
  | { supabase: ServerClient; user: User; denied?: undefined }
  | { denied: NextResponse }

/** Signed in and entitled, or the 401/403 to return. Every split bill route starts here. */
export async function authorizeSplitBill(): Promise<Access> {
  const supabase = await getSupabaseServer()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    return { denied: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  const denied = await requireEntitlement(user.id)
  return denied ? { denied } : { supabase, user }
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)
}

export function splitBillNotFound(): NextResponse {
  return NextResponse.json({ error: 'Split bill tidak ditemukan.' }, { status: 404 })
}

/** Request body as an object; malformed JSON reads as empty so validation can answer. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null)
  return typeof body === 'object' && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {}
}

/** A bill with all its rows, or null when it doesn't exist or belongs to someone else. */
export async function loadSplitBill(
  supabase: ServerClient,
  userId: string,
  id: string
): Promise<SplitBillDetail | null> {
  if (!isUuid(id)) return null

  const { data: bill, error } = await supabase
    .from('split_bills')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  if (!bill) return null

  const [participants, items, shares] = await Promise.all([
    supabase
      .from('split_bill_participants')
      .select('id, split_bill_id, name, contact, contact_type, is_owner, paid, paid_at, sort_order')
      .eq('split_bill_id', id)
      .eq('user_id', userId)
      .order('sort_order'),
    supabase
      .from('split_bill_items')
      .select('id, split_bill_id, name, quantity, unit_price, total_price, sort_order')
      .eq('split_bill_id', id)
      .eq('user_id', userId)
      .order('sort_order'),
    supabase
      .from('split_bill_item_shares')
      .select('item_id, participant_id')
      .eq('split_bill_id', id)
      .eq('user_id', userId),
  ])
  const failed = participants.error ?? items.error ?? shares.error
  if (failed) throw failed

  return {
    bill: bill as SplitBill,
    participants: (participants.data ?? []) as SplitBillParticipant[],
    items: (items.data ?? []) as SplitBillItem[],
    shares: (shares.data ?? []) as SplitBillShare[],
  }
}
