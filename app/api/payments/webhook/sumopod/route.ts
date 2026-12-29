import { NextRequest, NextResponse } from 'next/server'
import { closePendingOrder, coversOrder, findOrder, markOrderPaid } from '@/lib/payments/orders'
import {
  SumopodWebhookError,
  parseSumopodAmount,
  verifySumopodWebhook,
  type SumopodEvent,
} from '@/lib/payments/sumopod'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

const HANDLED_TYPES = ['payment.completed', 'payment.failed', 'payment.expired']

function reject(error: string, status: number) {
  return NextResponse.json({ error }, { status })
}

/** Null when the event is dealt with, or rightly ignored. Otherwise the refusal to send back. */
async function handleEvent(
  type: string,
  data: Record<string, unknown>,
  orderId: string,
  paymentId: string
): Promise<NextResponse | null> {
  const order = await findOrder('external_id', orderId)
  if (!order) {
    console.error('[payments/webhook/sumopod] no order for event', type, orderId)
    return reject('Order tidak ditemukan.', 404)
  }
  const isOwnPayment =
    order.provider === 'sumopod' && (!order.provider_ref || order.provider_ref === paymentId)

  if (type !== 'payment.completed') {
    // A leftover payment must not close an order that is now paid another way.
    if (isOwnPayment) await closePendingOrder(order, type === 'payment.failed' ? 'failed' : 'expired')
    return null
  }
  if (!isOwnPayment || !coversOrder(order, parseSumopodAmount(data.amount))) {
    console.error(
      '[payments/webhook/sumopod] payment does not match order',
      orderId,
      order.provider,
      paymentId,
      data.amount
    )
    return reject('Pembayaran tidak cocok dengan order.', 400)
  }
  await markOrderPaid(order, { paidAt: typeof data.paid_at === 'string' ? data.paid_at : null })
  return null
}

// POST: Notifikasi dari SumoPod. Publik; keasliannya dijamin oleh tanda tangan atau token.
export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  let event: SumopodEvent
  try {
    event = await verifySumopodWebhook(rawBody, (name) => request.headers.get(name))
  } catch (error) {
    if (error instanceof SumopodWebhookError) return reject(error.message, error.status)
    throw error
  }

  const { event_type: type, data } = event
  // `payment.test` and types we don't know: nothing to do.
  if (!HANDLED_TYPES.includes(type)) return NextResponse.json({ received: true })

  const { order_id: orderId, payment_id: paymentId } = data
  if (typeof orderId !== 'string' || !orderId || typeof paymentId !== 'string' || !paymentId) {
    return reject('Event tidak valid.', 400)
  }
  const eventId = request.headers.get('svix-id') || `sumopod:${paymentId}:${type}`

  try {
    const { data: seen, error: seenError } = await getSupabaseAdmin()
      .from('payment_events')
      .select('id')
      .eq('id', eventId)
      .maybeSingle()
    if (seenError) throw new Error(`Failed to read event: ${seenError.message}`)
    if (seen) return NextResponse.json({ received: true })

    const refusal = await handleEvent(type, data, orderId, paymentId)
    if (refusal) return refusal

    // Recorded only once handled, so a retry after a failure is not taken for a
    // duplicate. Handling is idempotent, so the same event twice is fine.
    const { error: recordError } = await getSupabaseAdmin()
      .from('payment_events')
      .upsert(
        { id: eventId, type, payload: event, provider: 'sumopod' },
        { onConflict: 'id', ignoreDuplicates: true }
      )
    if (recordError) {
      console.error('[payments/webhook/sumopod] failed to record event', eventId, recordError.message)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    // Not a 200: SumoPod has to send this event again.
    console.error('[payments/webhook/sumopod]', eventId, error)
    return reject('Event gagal diproses.', 500)
  }
}
