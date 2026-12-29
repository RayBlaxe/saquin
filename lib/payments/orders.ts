/** Lifecycle of `payment_orders`. Server only: writes with the service role. */

import { createHash, randomBytes } from 'node:crypto'
import { PLAN, type CheckoutOrder, type PaymentStatus } from '@/lib/billing'
import { grantLifetimeEntitlement } from '@/lib/entitlements'
import { createQrisOrder, getFintarOrder } from '@/lib/payments/fintar'
import { resolveProviderOrder } from '@/lib/payments/providers'
import { createSumopodOrder } from '@/lib/payments/sumopod'
import type { PaymentProvider, ProviderTransaction } from '@/lib/payments/types'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

export interface PaymentOrderRow {
  id: string
  user_id: string
  provider: PaymentProvider
  provider_ref: string | null
  external_id: string
  customer_email: string | null
  amount: number
  status: PaymentStatus
  qr_string: string | null
  checkout_url: string | null
  expires_at: string | null
  paid_at: string | null
  created_at: string
}

export const ORDER_COLUMNS =
  'id, user_id, provider, provider_ref, external_id, customer_email, amount, status, qr_string, checkout_url, expires_at, paid_at, created_at'

/** How long an order with nothing to pay with counts as still being created by another request. */
const CREATE_WINDOW_MS = 30_000
const CREATE_POLL_MS = 500
/** How long a second request waits for the first one, which may have to try both providers. */
const CREATE_WAIT_MS = 27_000
/** How long after its creation an unpaid order is still checked with Fintar. */
const RECONCILE_WINDOW_MS = 48 * 60 * 60_000

export function toCheckoutOrder(order: PaymentOrderRow): CheckoutOrder {
  return {
    id: order.id,
    amount: order.amount,
    status: order.status,
    qrString: order.qr_string,
    checkoutUrl: order.checkout_url,
    expiresAt: order.expires_at,
  }
}

/** Whether a provider has given the order a QR or a payment page. */
function isReady(order: PaymentOrderRow): boolean {
  return !!order.qr_string || !!order.checkout_url
}

/** A pending order that can still be paid, by QR or on the provider's page. */
export function isPayable(order: PaymentOrderRow): boolean {
  return (
    order.status === 'pending' &&
    isReady(order) &&
    !!order.expires_at &&
    new Date(order.expires_at).getTime() > Date.now()
  )
}

/** One order by a unique column. Pass `userId` to only find that user's own. */
export async function findOrder(
  column: 'id' | 'external_id' | 'provider_ref',
  value: string,
  userId?: string
): Promise<PaymentOrderRow | null> {
  let query = getSupabaseAdmin().from('payment_orders').select(ORDER_COLUMNS).eq(column, value)
  if (userId) query = query.eq('user_id', userId)
  const { data, error } = await query.limit(1).maybeSingle()
  if (error) throw new Error(`Failed to read order: ${error.message}`)
  return data as PaymentOrderRow | null
}

async function findLatestOrder(userId: string): Promise<PaymentOrderRow | null> {
  const { data, error } = await getSupabaseAdmin()
    .from('payment_orders')
    .select(ORDER_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Failed to read orders: ${error.message}`)
  return data as PaymentOrderRow | null
}

/**
 * Record a payment and open access. Safe to repeat. Works from any status,
 * since the money can arrive after the order was closed here.
 *
 * Access is granted before the order is marked, so a failure in between leaves
 * the order pending for the next webhook or status check to finish.
 */
export async function markOrderPaid(
  order: PaymentOrderRow,
  { paidAt }: { paidAt?: string | null } = {}
): Promise<PaymentOrderRow> {
  if (order.status === 'paid') return order
  await grantLifetimeEntitlement({ userId: order.user_id, orderId: order.id })

  const paid_at = paidAt && !Number.isNaN(Date.parse(paidAt)) ? paidAt : new Date().toISOString()
  const { error } = await getSupabaseAdmin()
    .from('payment_orders')
    .update({ status: 'paid', paid_at })
    .eq('id', order.id)
    .neq('status', 'paid')
  if (error) throw new Error(`Failed to mark order paid: ${error.message}`)
  return { ...order, status: 'paid', paid_at }
}

/** Close an unpaid order. An order that is no longer pending keeps its status. */
export async function closePendingOrder(order: PaymentOrderRow, status: 'expired' | 'failed') {
  const { error } = await getSupabaseAdmin()
    .from('payment_orders')
    .update({ status })
    .eq('id', order.id)
    .eq('status', 'pending')
  if (error) throw new Error(`Failed to close order: ${error.message}`)
}

/** Whether a payment covers the order. A missing amount never does. */
export function coversOrder(order: PaymentOrderRow, amount: number | null): boolean {
  return amount !== null && amount >= order.amount
}

/**
 * Bring an unpaid order up to date with Fintar. Orders already closed here count
 * too, since the money can arrive late. Unchanged when Fintar can't be reached.
 * SumoPod has no status endpoint, so its orders only change through the webhook.
 */
export async function reconcileOrder(order: PaymentOrderRow): Promise<PaymentOrderRow> {
  if (order.provider !== 'fintar') return order
  if (order.status === 'paid' || !order.provider_ref) return order
  if (Date.now() - new Date(order.created_at).getTime() >= RECONCILE_WINDOW_MS) return order
  const transaction = await getFintarOrder(order.provider_ref)
  if (!transaction) return order

  if (transaction.status === 'succeeded') {
    if (!coversOrder(order, transaction.amount)) {
      console.error('[payments] amount mismatch', order.external_id, transaction.amount)
      return order
    }
    const paidAt = transaction.raw.paid_at
    return markOrderPaid(order, { paidAt: typeof paidAt === 'string' ? paidAt : null })
  }
  if (transaction.status === 'expired' || transaction.status === 'failed') {
    await closePendingOrder(order, transaction.status)
    // Read back: a webhook may have marked it paid in the meantime.
    return (await findOrder('id', order.id)) ?? order
  }
  return order
}

/**
 * Id for the order that follows `previousId`. Two simultaneous requests see the
 * same previous order and so get the same id; the primary key lets only one in.
 */
function nextOrderId(userId: string, previousId: string | null): string {
  const hex = createHash('sha256').update(`saquin-order:${userId}:${previousId ?? 'first'}`).digest('hex')
  // Shaped as a valid UUID (version 8, custom data).
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/** Wait for the request that is creating this order. Null when it fails or takes too long. */
async function waitForReadyOrder(orderId: string): Promise<PaymentOrderRow | null> {
  const deadline = Date.now() + CREATE_WAIT_MS
  for (;;) {
    const order = await findOrder('id', orderId)
    if (!order || order.status === 'paid' || isPayable(order)) return order
    if (order.status !== 'pending' || Date.now() > deadline) return null
    await new Promise((resolve) => setTimeout(resolve, CREATE_POLL_MS))
  }
}

/** The order the user can already pay, or null when a new one is needed. */
export async function findReusableOrder(
  userId: string
): Promise<{ order: PaymentOrderRow | null; latestId: string | null }> {
  const latest = await findLatestOrder(userId)
  if (!latest) return { order: null, latestId: null }
  if (latest.status !== 'pending') return { order: null, latestId: latest.id }
  if (isPayable(latest)) return { order: latest, latestId: latest.id }

  if (!isReady(latest)) {
    // Being created by another request right now, or left behind by one that died.
    if (Date.now() - new Date(latest.created_at).getTime() < CREATE_WINDOW_MS) {
      const order = await waitForReadyOrder(latest.id)
      if (order) return { order, latestId: latest.id }
    }
    await closePendingOrder(latest, 'failed')
    return { order: null, latestId: latest.id }
  }

  // The time to pay ran out. It may have been paid at the last second, so ask before
  // letting the user pay again.
  const current = await reconcileOrder(latest)
  if (current.status === 'paid') return { order: current, latestId: latest.id }
  await closePendingOrder(latest, 'expired')
  return { order: null, latestId: latest.id }
}

interface CreateOrderInput {
  userId: string
  /** The user's newest order, from findReusableOrder. */
  latestId: string | null
  customerName: string
  customerEmail: string
}

/** Create the payment with the first provider that manages to. Throws when none does. */
async function createTransaction(
  order: PaymentOrderRow,
  customer: { name: string; email: string }
): Promise<{ provider: PaymentProvider; transaction: ProviderTransaction }> {
  for (const provider of resolveProviderOrder()) {
    try {
      const transaction =
        provider === 'sumopod'
          ? await createSumopodOrder({ externalId: order.external_id, amount: order.amount })
          : await createQrisOrder({
              externalId: order.external_id,
              // Per-order reference: unique per row and inside the request body, so a
              // retry can never reuse a key with a different body (Fintar answers 409).
              idempotencyKey: order.external_id,
              customerName: customer.name,
              customerEmail: customer.email,
              amount: order.amount,
              description: `SaquIn ${PLAN.name} — ${PLAN.label}`,
            })
      return { provider, transaction }
    } catch (error) {
      console.error(`[payments] ${provider} create failed`, order.external_id, error)
    }
  }
  throw new Error('No provider could create the payment')
}

/** Create an order and its payment. Null when that fails; the order is then closed. */
export async function createOrder({
  userId,
  latestId,
  customerName,
  customerEmail,
}: CreateOrderInput): Promise<PaymentOrderRow | null> {
  const admin = getSupabaseAdmin()
  const { data, error } = await admin
    .from('payment_orders')
    .insert({
      id: nextOrderId(userId, latestId),
      user_id: userId,
      external_id: `SAQ-${randomBytes(4).toString('hex').toUpperCase()}`,
      customer_email: customerEmail,
      amount: PLAN.price,
      status: 'pending',
    })
    .select(ORDER_COLUMNS)
    .single()
  // Unique violation: a double click got here first, so share its order.
  if (error?.code === '23505') return waitForReadyOrder(nextOrderId(userId, latestId))
  if (error) throw new Error(`Failed to create order: ${error.message}`)
  const order = data as PaymentOrderRow

  try {
    const { provider, transaction } = await createTransaction(order, {
      name: customerName,
      email: customerEmail,
    })
    const { data: updated, error: updateError } = await admin
      .from('payment_orders')
      .update({
        provider,
        provider_ref: transaction.id,
        qr_string: transaction.qrString,
        checkout_url: transaction.checkoutUrl,
        expires_at: transaction.expiresAt,
        provider_payload: transaction.raw,
      })
      .eq('id', order.id)
      .select(ORDER_COLUMNS)
      .single()
    if (updateError) throw new Error(`Failed to save payment: ${updateError.message}`)
    return updated as PaymentOrderRow
  } catch (cause) {
    console.error('[payments] create failed', order.external_id, cause)
    await closePendingOrder(order, 'failed')
    return null
  }
}
