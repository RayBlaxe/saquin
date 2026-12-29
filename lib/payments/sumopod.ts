/**
 * SumoPod Managed Payment API client. Server only: uses the secret API key.
 *
 * SumoPod can only create payments. There is no status endpoint, so the webhook
 * is the one way to learn that an order was paid.
 */

import { createHmac, timingSafeEqual } from 'node:crypto'
import type { ProviderTransaction } from '@/lib/payments/types'

const DEFAULT_BASE_URL = 'https://api-pay.sumopod.com'
const DEFAULT_SITE_URL = 'https://saquin.vercel.app'
/** Together with Fintar's timeout this has to stay below CREATE_WAIT_MS in orders.ts. */
const REQUEST_TIMEOUT_MS = 10_000
const EXPIRES_IN_HOURS = 1
const WEBHOOK_TOLERANCE_SECONDS = 300

export function isSumopodConfigured(): boolean {
  return !!process.env.SUMOPOD_API_KEY?.trim()
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

/** An amount from SumoPod as a number; null when absent or not numeric. */
export function parseSumopodAmount(value: unknown): number | null {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : null
}

interface CreateSumopodOrderInput {
  externalId: string
  amount: number
}

/** Create a payment. Throws unless SumoPod returns a payment page for exactly `amount`. */
export async function createSumopodOrder({
  externalId,
  amount,
}: CreateSumopodOrderInput): Promise<ProviderTransaction> {
  const apiKey = process.env.SUMOPOD_API_KEY?.trim()
  if (!apiKey) throw new Error('SUMOPOD_API_KEY is not set')
  const baseUrl = (process.env.SUMOPOD_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '')
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, '')

  const res = await fetch(`${baseUrl}/api/v1/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'SaquIn/1.0 (+https://saquin.vercel.app)',
      'X-Api-Key': apiKey,
    },
    body: JSON.stringify({
      order_id: externalId,
      amount,
      currency: 'IDR',
      expires_in_hours: EXPIRES_IN_HOURS,
      payment_method_type_code: 'QRIS',
      success_return_url: `${siteUrl}/billing?paid=1`,
      cancel_return_url: `${siteUrl}/billing`,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const text = await res.text().catch(() => '')
  let parsed: unknown = null
  try {
    parsed = JSON.parse(text)
  } catch {
    // Not JSON: keep the raw snippet below for the error message.
  }
  const body = asRecord(parsed)
  if (!res.ok) {
    const requestId = asText(body.request_id)
    const detail = asText(body.message) ?? (text.trim().slice(0, 600) || 'no error message')
    throw new Error(
      `SumoPod ${res.status}: ${detail}${requestId ? ` (request ${requestId})` : ''}`
    )
  }

  const id = asText(body.payment_id)
  if (!id) throw new Error('SumoPod response has no payment_id')
  // Ends up in an href, so nothing but https gets through.
  const checkoutUrl = asText(body.payment_link_url)
  if (!checkoutUrl?.startsWith('https://')) throw new Error('SumoPod response has no usable payment_link_url')
  const charged = parseSumopodAmount(body.amount)
  if (charged !== null && charged !== amount) {
    throw new Error(`SumoPod amount ${charged} differs from the requested ${amount}`)
  }

  const expiresAt = new Date(asText(body.expires_at) ?? NaN)
  return {
    id,
    status: asText(body.status) ?? '',
    amount: charged,
    qrString: null,
    checkoutUrl,
    expiresAt: Number.isNaN(expiresAt.getTime())
      ? new Date(Date.now() + EXPIRES_IN_HOURS * 60 * 60_000).toISOString()
      : expiresAt.toISOString(),
    raw: body,
  }
}

export interface SumopodEvent {
  event_type: string
  data: Record<string, unknown>
}

/** A webhook request that was turned down, with the HTTP status to answer. */
export class SumopodWebhookError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 401 | 503
  ) {
    super(message)
    this.name = 'SumopodWebhookError'
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

interface SvixInput {
  rawBody: string
  id: string | null
  timestamp: string | null
  /** Space-separated `v1,<base64>` entries; one match is enough. */
  signature: string | null
  /** `whsec_<base64>` */
  secret: string
}

/** Check a Svix signature against the raw request body. */
export function verifySvixSignature({ rawBody, id, timestamp, signature, secret }: SvixInput): boolean {
  if (!id || !timestamp || !signature) return false
  if (!/^\d{1,12}$/.test(timestamp)) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > WEBHOOK_TOLERANCE_SECONDS) return false

  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  // An empty key would let anyone sign.
  if (key.length === 0) return false
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest('base64')
  return signature.split(' ').some((entry) => entry.startsWith('v1,') && safeEqual(entry.slice(3), expected))
}

/**
 * Authenticate and parse a webhook request. The signature is required as soon as
 * its secret is set; the token only counts without one. Throws SumopodWebhookError
 * when the request is refused, also when neither secret is configured.
 */
export async function verifySumopodWebhook(
  rawBody: string,
  getHeader: (name: string) => string | null
): Promise<SumopodEvent> {
  const secret = process.env.SUMOPOD_WEBHOOK_SECRET?.trim()
  const token = process.env.SUMOPOD_WEBHOOK_TOKEN?.trim()

  if (secret) {
    const valid = verifySvixSignature({
      rawBody,
      id: getHeader('svix-id'),
      timestamp: getHeader('svix-timestamp'),
      signature: getHeader('svix-signature'),
      secret,
    })
    if (!valid) throw new SumopodWebhookError('Signature tidak valid.', 401)
  } else if (token) {
    if (!safeEqual(getHeader('x-webhook-token') ?? '', token)) {
      throw new SumopodWebhookError('Token tidak valid.', 401)
    }
  } else {
    throw new SumopodWebhookError('Webhook belum dikonfigurasi.', 503)
  }

  let event: Record<string, unknown> = {}
  try {
    event = asRecord(JSON.parse(rawBody))
  } catch {
    // Falls through to the check below.
  }
  const eventType = asText(event.event_type)
  if (!eventType) throw new SumopodWebhookError('Event tidak valid.', 400)
  return { ...event, event_type: eventType, data: asRecord(event.data) }
}
