import { NextRequest, NextResponse } from 'next/server'
import {
  authorizeSplitBill,
  isUuid,
  loadSplitBill,
  readJsonObject,
  splitBillNotFound,
} from '@/lib/splitBillServer'

interface Context {
  params: Promise<{ id: string }>
}

export async function GET(_request: NextRequest, { params }: Context) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied

    const { id } = await params
    const detail = await loadSplitBill(access.supabase, access.user.id, id)
    return detail ? NextResponse.json(detail) : splitBillNotFound()
  } catch (error) {
    console.error('[split-bill/get]', error)
    return NextResponse.json({ error: 'Split bill gagal dimuat. Coba lagi beberapa saat.' }, { status: 500 })
  }
}

/** Mark one participant as paid or unpaid. Body: `{ participantId, paid }`. */
export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied
    const { supabase, user } = access

    const { id } = await params
    const { participantId, paid } = await readJsonObject(request)
    if (!isUuid(participantId) || typeof paid !== 'boolean') {
      return NextResponse.json({ error: 'Data peserta tidak valid.' }, { status: 400 })
    }

    const detail = await loadSplitBill(supabase, user.id, id)
    if (!detail) return splitBillNotFound()
    if (!detail.participants.some((p) => p.id === participantId)) {
      return NextResponse.json({ error: 'Peserta tidak ditemukan.' }, { status: 404 })
    }
    if (detail.bill.payer_participant_id === participantId) {
      return NextResponse.json({ error: 'Yang menalangi tidak punya tagihan.' }, { status: 400 })
    }

    const { data: participant, error } = await supabase
      .from('split_bill_participants')
      .update({ paid, paid_at: paid ? new Date().toISOString() : null })
      .eq('id', participantId)
      .eq('split_bill_id', id)
      .eq('user_id', user.id)
      .select('id, split_bill_id, name, contact, contact_type, is_owner, paid, paid_at, sort_order')
      .single()
    if (error) throw error

    // Re-read instead of trusting the snapshot above: two people may be marked at once.
    const { data: unpaid, error: unpaidError } = await supabase
      .from('split_bill_participants')
      .select('id')
      .eq('split_bill_id', id)
      .eq('user_id', user.id)
      .eq('paid', false)
    if (unpaidError) throw unpaidError
    const { error: statusError } = await supabase
      .from('split_bills')
      .update({ status: unpaid.length === 0 ? 'settled' : 'active' })
      .eq('id', id)
      .eq('user_id', user.id)
    if (statusError) throw statusError

    return NextResponse.json({ participant })
  } catch (error) {
    console.error('[split-bill/patch]', error)
    return NextResponse.json({ error: 'Status gagal diubah. Coba lagi beberapa saat.' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied

    const { id } = await params
    if (!isUuid(id)) return splitBillNotFound()
    const { data, error } = await access.supabase
      .from('split_bills')
      .delete()
      .eq('id', id)
      .eq('user_id', access.user.id)
      .select('id')
    if (error) throw error
    return data.length > 0 ? NextResponse.json({ deleted: true }) : splitBillNotFound()
  } catch (error) {
    console.error('[split-bill/delete]', error)
    return NextResponse.json({ error: 'Split bill gagal dihapus. Coba lagi beberapa saat.' }, { status: 500 })
  }
}
