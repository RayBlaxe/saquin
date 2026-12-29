/** Which payment provider to use, and in what order. Server only. */

import { isFintarConfigured } from '@/lib/payments/fintar'
import { isSumopodConfigured } from '@/lib/payments/sumopod'
import type { PaymentProvider } from '@/lib/payments/types'

/** The provider named by PAYMENT_PROVIDER; anything unknown means Fintar. */
export function parsePrimaryProvider(value: string | undefined): PaymentProvider {
  return value?.trim().toLowerCase() === 'sumopod' ? 'sumopod' : 'fintar'
}

/** The primary provider, then the other one if it is configured. */
export function orderProviders(
  primary: PaymentProvider,
  configured: Record<PaymentProvider, boolean>
): PaymentProvider[] {
  const secondary = primary === 'fintar' ? 'sumopod' : 'fintar'
  // Primary first; the other one only when it can actually take a payment.
  const order: PaymentProvider[] = [primary, secondary]
  return order.filter((provider) => configured[provider])
}

export function primaryProvider(): PaymentProvider {
  return parsePrimaryProvider(process.env.PAYMENT_PROVIDER)
}

export function resolveProviderOrder(): PaymentProvider[] {
  return orderProviders(primaryProvider(), { fintar: isFintarConfigured(), sumopod: isSumopodConfigured() })
}

/** Whether there is any provider that can take a payment. */
export function isPaymentConfigured(): boolean {
  return isFintarConfigured() || isSumopodConfigured()
}
