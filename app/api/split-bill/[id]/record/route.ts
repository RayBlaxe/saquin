import { NextRequest, NextResponse } from 'next/server'
import { defaultCategoryForFlow, isCategoryAllowedForFlow } from '@/lib/categoryBuckets'
import { authorizeSplitBill, loadSplitBill, readJsonObject, splitBillNotFound } from '@/lib/splitBillServer'
import { buildSplitPeople, splitBillName } from '@/lib/splitBillView'

function alreadyRecorded() {
  return NextResponse.json({ error: 'Porsi kamu sudah tercatat di transaksi.' }, { status: 409 })
}

/**
 * Record the owner's share as an expense. Body: `{ source_account, category? }`.
 * The amount is computed here, never taken from the client. The balance follows
 * from `trg_sync_account_balance`.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied
    const { supabase, user } = access

    const { id } = await params
    const body = await readJsonObject(request)
    const detail = await loadSplitBill(supabase, user.id, id)
    if (!detail) return splitBillNotFound()
    if (detail.bill.recorded_transaction_id) return alreadyRecorded()

    const owner = buildSplitPeople(detail).find((p) => p.participant.is_owner)
    if (!owner || owner.share.total <= 0) {
      return NextResponse.json({ error: 'Porsi kamu Rp 0, tidak ada yang perlu dicatat.' }, { status: 422 })
    }

    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim().slice(0, 100)
        : defaultCategoryForFlow('EXPENSE')
    if (!isCategoryAllowedForFlow(category, 'EXPENSE')) {
      return NextResponse.json({ error: 'Kategori ini bukan untuk pengeluaran.' }, { status: 422 })
    }

    const { data: account, error: accountError } = await supabase
      .from('accounts')
      .select('account_name')
      .eq('user_id', user.id)
      .eq('account_name', typeof body.source_account === 'string' ? body.source_account : '')
      .limit(1)
      .maybeSingle()
    if (accountError) throw accountError
    if (!account) {
      return NextResponse.json({ error: 'Pilih salah satu dompet kamu.' }, { status: 422 })
    }

    const { data: transaction, error: insertError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        flow_type: 'EXPENSE',
        amount: owner.share.total,
        category,
        source_account: account.account_name,
        transaction_date:
          detail.bill.receipt_date ||
          new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }),
        description: `Split bill: ${splitBillName(detail.bill)}`,
        merchant_name: detail.bill.merchant_name,
        raw_prompt: '[Split Bill]',
      })
      .select('id')
      .single()
    if (insertError) throw insertError

    // Claim the bill only if nobody else did in the meantime.
    const { data: claimed, error: claimError } = await supabase
      .from('split_bills')
      .update({ recorded_transaction_id: transaction.id })
      .eq('id', id)
      .eq('user_id', user.id)
      .is('recorded_transaction_id', null)
      .select('id')
    if (claimError || claimed.length === 0) {
      // Deleting the transaction makes the trigger give the balance back.
      const { error: rollbackError } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transaction.id)
        .eq('user_id', user.id)
      if (rollbackError) console.error('[split-bill/record] rollback failed', transaction.id, rollbackError)
      if (claimError) throw claimError
      return alreadyRecorded()
    }

    return NextResponse.json({ transactionId: transaction.id, amount: owner.share.total }, { status: 201 })
  } catch (error) {
    console.error('[split-bill/record]', error)
    return NextResponse.json({ error: 'Porsi kamu gagal dicatat. Coba lagi beberapa saat.' }, { status: 500 })
  }
}
