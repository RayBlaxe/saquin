/**
 * Plan constants and billing types. Safe to import from the browser: no secrets
 * here. The server always charges PLAN.price, never an amount sent by a client.
 */

/** The prices are also written out in public/llms.txt and public/llms-full.txt: update them together. */
export const PLAN = {
  id: 'starter',
  name: 'Starter',
  price: 15000,
  priceNormal: 25000,
  period: 'lifetime',
  label: 'Sekali bayar · Akses selamanya',
} as const

export const PLAN_DISCOUNT_PERCENT = Math.round((1 - PLAN.price / PLAN.priceNormal) * 100)

export const PAYMENT_NOT_CONFIGURED_MESSAGE = 'Pembayaran QRIS belum dikonfigurasi.'

export type PaymentStatus = 'pending' | 'paid' | 'expired' | 'failed'

export interface EntitlementRow {
  user_id: string
  plan: string
  purchase_type: 'lifetime' | 'monthly' | 'trial' | 'grant'
  source: 'purchase' | 'promo' | 'admin' | 'grant'
  order_id: string | null
  granted_at: string
  /** Null means the access never ends. */
  expires_at: string | null
  note: string | null
}

/** An order as the checkout shows it. */
export interface CheckoutOrder {
  id: string
  amount: number
  status: PaymentStatus
  qrString: string | null
  checkoutUrl: string | null
  expiresAt: string | null
}

export function isEntitlementActive(row: Pick<EntitlementRow, 'expires_at'> | null | undefined): boolean {
  if (!row) return false
  return row.expires_at === null || new Date(row.expires_at).getTime() > Date.now()
}

/** Usernames sign in through a made-up `…@<app>.local` address that can't receive mail. */
export function isInternalEmail(email: string): boolean {
  return /\.local$/i.test(email.trim())
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !isInternalEmail(email)
}
