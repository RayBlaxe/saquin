/** Types shared by the payment providers. */

export type PaymentProvider = 'fintar' | 'sumopod'

/** A payment as a provider reports it, ready to be saved on its order. */
export interface ProviderTransaction {
  id: string
  status: string
  amount: number | null
  /** Null when the provider only has a hosted payment page. */
  qrString: string | null
  checkoutUrl: string | null
  /** ISO timestamp, or null when the provider sent none. */
  expiresAt: string | null
  /** The payment as the provider sent it. */
  raw: Record<string, unknown>
}
