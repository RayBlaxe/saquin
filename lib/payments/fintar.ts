/** Fintar (QRIS) API client. Server only: uses the secret API key. */

import { createHmac, timingSafeEqual } from 'node:crypto'

const DEFAULT_BASE_URL = 'https://api.fintar.id'
/** Shorter than CREATE_WINDOW_MS in orders.ts, so a slow call ends before its order is given up on. */
const REQUEST_TIMEOUT_MS = 15_000
const EXPIRES_IN_MINUTES = 60
const WEBHOOK_TOLERANCE_SECONDS = 300

export interface FintarTransaction {
  id: string
  status: string
  amount: number | null
  qrString: string | null
  checkoutUrl: string | null
  /** ISO timestamp, or null when Fintar sent none. */
  expiresAt: string | null
  /** The transaction as Fintar sent it. */
  raw: Record<string, unknown>
}

export function isFintarConfigured(): boolean {
  return !!process.env.FINTAR_API_KEY?.trim()
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null
}

/** An amount from Fintar as a number; null when absent or not numeric. */
export function parseFintarAmount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : null
}

function parseTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  // Numbers are Unix seconds.
  const date = new Date(typeof value === 'number' ? value * 1000 : value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** Error bodies come in several shapes: `message`, `error.message` or `error`. */
function errorMessage(body: Record<string, unknown>, status: number): string {
  const message = asText(body.message) ?? asText(asRecord(body.error).message) ?? asText(body.error)
  return `Fintar ${status}: ${message ?? 'no error message'}`
}

async function requestTransaction(path: string, init: RequestInit = {}): Promise<FintarTransaction> {
  const apiKey = process.env.FINTAR_API_KEY?.trim()
  if (!apiKey) throw new Error('FINTAR_API_KEY is not set')
  const baseUrl = (process.env.FINTAR_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '')

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${apiKey}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  const body = asRecord(await res.json().catch(() => null))
  if (!res.ok) throw new Error(errorMessage(body, res.status))

  // Fintar returns the transaction object at the top level (no `data` wrapper).
  const data = asRecord(body.data ?? body)
  const id = asText(data.id)
  if (!id) throw new Error('Fintar response has no transaction id')

  const checkoutUrl = asText(data.checkout_url)
  return {
    id,
    status: asText(data.status) ?? '',
    amount: parseFintarAmount(data.amount),
    qrString: asText(asRecord(data.payment).qr_string),
    // Ends up in an href, so nothing but https gets through.
    checkoutUrl: checkoutUrl?.startsWith('https://') ? checkoutUrl : null,
    expiresAt: parseTimestamp(data.expires_at),
    raw: data,
  }
}

interface CreateQrisOrderInput {
  externalId: string
  idempotencyKey: string
  customerName: string
  customerEmail: string
  amount: number
  description: string
}

/** Create a QRIS payment. Throws unless Fintar returns a QR for exactly `amount`. */
export async function createQrisOrder(input: CreateQrisOrderInput) {
  const transaction = await requestTransaction('/v1/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({
      customer: { name: input.customerName, email: input.customerEmail },
      order_items: [{ name: 'SaquIn Starter — Akses Selamanya', price: input.amount, quantity: 1 }],
      amount: input.amount,
      description: input.description,
      external_id: input.externalId,
      payment_methods: ['qris'],
      expires_in_minutes: EXPIRES_IN_MINUTES,
    }),
  })

  if (!transaction.qrString) throw new Error('Fintar response has no qr_string')
  if (transaction.amount !== null && transaction.amount !== input.amount) {
    throw new Error(`Fintar amount ${transaction.amount} differs from the requested ${input.amount}`)
  }
  return {
    ...transaction,
    qrString: transaction.qrString,
    expiresAt: transaction.expiresAt ?? new Date(Date.now() + EXPIRES_IN_MINUTES * 60_000).toISOString(),
  }
}

/** Look up a transaction by its Fintar id. Null when Fintar can't be reached or refuses. */
export async function getFintarOrder(providerRef: string): Promise<FintarTransaction | null> {
  try {
    return await requestTransaction(`/v1/transactions/${encodeURIComponent(providerRef)}`)
  } catch (error) {
    console.error('[fintar] lookup failed', error)
    return null
  }
}

/**
 * Check a `Fintar-Signature-V1: t=<unix>,v1=<hex>[,v1=<hex>]` header against the
 * raw request body. Several v1 values appear while a secret is being rotated;
 * one match is enough.
 */
export function verifyFintarWebhook(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) return false

  let timestamp = ''
  const signatures: string[] = []
  for (const part of signatureHeader.split(',')) {
    const separator = part.indexOf('=')
    const key = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    if (key === 't') timestamp = value
    else if (key === 'v1') signatures.push(value)
  }

  if (!/^\d{1,12}$/.test(timestamp)) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > WEBHOOK_TOLERANCE_SECONDS) return false

  // Fintar's docs sign with the secret string as-is. Secrets may come as
  // `whsec_<base64>`; accept that form decoded too, so either style verifies.
  const keys: Array<string | Buffer> = [secret]
  if (secret.startsWith('whsec_')) {
    const decoded = Buffer.from(secret.slice('whsec_'.length), 'base64')
    if (decoded.length > 0) keys.push(decoded)
  }
  return keys.some((key) => {
    const expected = createHmac('sha256', key).update(`${timestamp}.${rawBody}`).digest()
    return signatures.some(
      (signature) => /^[0-9a-f]{64}$/i.test(signature) && timingSafeEqual(Buffer.from(signature, 'hex'), expected)
    )
  })
}
