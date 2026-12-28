import { NextRequest, NextResponse } from 'next/server'
import { computeSplit } from '@/lib/splitBill'
import { parseSplitBillPayload } from '@/lib/splitBillInput'
import { authorizeSplitBill } from '@/lib/splitBillServer'

export async function POST(request: NextRequest) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied
    const { supabase, user } = access

    const parsed = parseSplitBillPayload(await request.json().catch(() => null))
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 422 })
    const input = parsed.data

    // Ids are generated here so items, people and shares can be linked up front.
    const billId = crypto.randomUUID()
    const participantIds = new Map(input.participants.map((p) => [p.temp_id, crypto.randomUUID()]))
    const itemRows = input.items.map((item) => ({ item, id: crypto.randomUUID() }))
    const payerId = participantIds.get(input.payer_participant_temp_id)!

    const shareRows = itemRows.flatMap(({ item, id }) =>
      item.participant_temp_ids.map((tempId) => ({
        split_bill_id: billId,
        item_id: id,
        participant_id: participantIds.get(tempId)!,
        user_id: user.id,
      }))
    )

    // The payer and anyone who owes nothing have nothing left to settle.
    const { perParticipant } = computeSplit(
      input,
      [...participantIds.values()].map((id) => ({ id })),
      itemRows.map(({ item, id }) => ({ id, name: item.name, total_price: item.total_price })),
      shareRows
    )
    const now = new Date().toISOString()
    const settledIds = new Set(
      perParticipant.filter((p) => p.participantId === payerId || p.total === 0).map((p) => p.participantId)
    )

    const { error: billError } = await supabase.from('split_bills').insert({
      id: billId,
      user_id: user.id,
      title: input.title,
      merchant_name: input.merchant_name,
      receipt_date: input.receipt_date,
      notes: input.notes,
      subtotal: input.subtotal,
      tax_amount: input.tax_amount,
      service_amount: input.service_amount,
      discount_amount: input.discount_amount,
      other_fee: input.other_fee,
      total: input.total,
      status: settledIds.size === input.participants.length ? 'settled' : 'active',
    })
    if (billError) throw billError

    try {
      const { error: participantsError } = await supabase.from('split_bill_participants').insert(
        input.participants.map((p) => {
          const id = participantIds.get(p.temp_id)!
          const paid = settledIds.has(id)
          return {
            id,
            split_bill_id: billId,
            user_id: user.id,
            name: p.name,
            contact: p.contact,
            contact_type: p.contact_type,
            is_owner: p.is_owner,
            sort_order: p.sort_order,
            paid,
            paid_at: paid ? now : null,
          }
        })
      )
      if (participantsError) throw participantsError

      const { error: itemsError } = await supabase.from('split_bill_items').insert(
        itemRows.map(({ item, id }) => ({
          id,
          split_bill_id: billId,
          user_id: user.id,
          name: item.name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
          sort_order: item.sort_order,
        }))
      )
      if (itemsError) throw itemsError

      const { error: sharesError } = await supabase.from('split_bill_item_shares').insert(shareRows)
      if (sharesError) throw sharesError

      // Last, because it references a participant that references the bill.
      const { error: payerError } = await supabase
        .from('split_bills')
        .update({ payer_participant_id: payerId })
        .eq('id', billId)
        .eq('user_id', user.id)
      if (payerError) throw payerError
    } catch (error) {
      // Deleting the bill cascades to whatever was written.
      const { error: rollbackError } = await supabase
        .from('split_bills')
        .delete()
        .eq('id', billId)
        .eq('user_id', user.id)
      if (rollbackError) console.error('[split-bill] rollback failed', billId, rollbackError)
      throw error
    }

    return NextResponse.json({ id: billId }, { status: 201 })
  } catch (error) {
    console.error('[split-bill]', error)
    return NextResponse.json(
      { error: 'Split bill gagal disimpan. Coba lagi beberapa saat.' },
      { status: 500 }
    )
  }
}
