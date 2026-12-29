import { NextRequest, NextResponse } from 'next/server'
import { parseFintarAmount, verifyFintarWebhook } from '@/lib/payments/fintar'
import { closePendingOrder, coversOrder, findOrder, markOrderPaid } from '@/lib/payments/orders'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

interface FintarEvent {
  id: string
  type: string
  data: Record<string, unknown>
}

function parseEvent(rawBody: string): FintarEvent | null {
  try {
    const event = JSON.parse(rawBody)
    if (typeof event?.id !== 'string' || !event.id || typeof event.type !== 'string') return null
    return { id: event.id, type: event.type, data: event.data ?? {} }
  } catch {
    return null
  }
}

async function findEventOrder(data: Record<string, unknown>) {
  const { external_id: externalId, payment_request_id: providerRef } = data
  if (typeof externalId === 'string' && externalId) {
    const order = await findOrder('external_id', externalId)
    if (order) return order
  }
  return typeof providerRef === 'string' && providerRef ? findOrder('provider_ref', providerRef) : null
}

/** True when the event is dealt with, or rightly ignored. False when Fintar should send it again. */
async function handleEvent({ id, type, data }: FintarEvent): Promise<boolean> {
  if (type !== 'payment.paid' && type !== 'payment.expired' && type !== 'payment.failed') return true

  const order = await findEventOrder(data)
  if (!order) {
    console.error('[payments/webhook] no order for event', id, type)
    return false
  }

  if (type !== 'payment.paid') {
    // Fintar may hold a payment whose create call timed out here. Its expiry must
    // not close an order that has since moved to the fallback provider.
    if (order.provider !== 'fintar') return true
    await closePendingOrder(order, type === 'payment.expired' ? 'expired' : 'failed')
    return true
  }
  if (data.status !== 'succeeded' || !coversOrder(order, parseFintarAmount(data.amount))) {
    console.error('[payments/webhook] payment does not match order', id, order.external_id, data.status, data.amount)
    return false
  }
  await markOrderPaid(order, { paidAt: typeof data.paid_at === 'string' ? data.paid_at : null })
  return true
}

// POST: Notifikasi dari Fintar. Publik; keasliannya dijamin oleh tanda tangan.
export async function POST(request: NextRequest) {
  const secret = process.env.FINTAR_WEBHOOK_SECRET?.trim()
  if (!secret) {
    return NextResponse.json({ error: 'Webhook belum dikonfigurasi.' }, { status: 503 })
  }

  const rawBody = await request.text()
  const signatureHeader =
    request.headers.get('Fintar-Signature-V1') ?? request.headers.get('Fintar-Signature')
  if (!verifyFintarWebhook(rawBody, signatureHeader, secret)) {
    return NextResponse.json({ error: 'Signature tidak valid.' }, { status: 401 })
  }

  const event = parseEvent(rawBody)
  if (!event) {
    return NextResponse.json({ error: 'Event tidak valid.' }, { status: 400 })
  }

  try {
    const events = getSupabaseAdmin().from('payment_events')
    const { data: seen, error: seenError } = await events.select('id').eq('id', event.id).maybeSingle()
    if (seenError) throw new Error(`Failed to read event: ${seenError.message}`)
    if (seen) return NextResponse.json({ received: true })

    // Recorded only once handled. The other way around, a failure in between
    // would make Fintar's retry look like a duplicate and lose the payment.
    // Handling is idempotent, so the same event arriving twice at once is fine.
    if (!(await handleEvent(event))) {
      return NextResponse.json({ error: 'Event gagal diproses.' }, { status: 500 })
    }

    const { error: recordError } = await getSupabaseAdmin()
      .from('payment_events')
      .upsert(
        { id: event.id, type: event.type, payload: JSON.parse(rawBody), provider: 'fintar' },
        { onConflict: 'id', ignoreDuplicates: true }
      )
    if (recordError) console.error('[payments/webhook] failed to record event', event.id, recordError.message)

    return NextResponse.json({ received: true })
  } catch (error) {
    // Not a 200: Fintar has to send this event again.
    console.error('[payments/webhook]', event.id, error)
    return NextResponse.json({ error: 'Event gagal diproses.' }, { status: 500 })
  }
}
