// Run with: bun test lib
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, test } from 'node:test'
import { orderProviders, parsePrimaryProvider, resolveProviderOrder } from '@/lib/payments/providers'
import {
  SumopodWebhookError,
  createSumopodOrder,
  parseSumopodAmount,
  verifySumopodWebhook,
  verifySvixSignature,
} from '@/lib/payments/sumopod'

const ENV_NAMES = [
  'PAYMENT_PROVIDER',
  'FINTAR_API_KEY',
  'SUMOPOD_API_KEY',
  'SUMOPOD_BASE_URL',
  'SUMOPOD_WEBHOOK_SECRET',
  'SUMOPOD_WEBHOOK_TOKEN',
  'NEXT_PUBLIC_SITE_URL',
]
const originalEnv = ENV_NAMES.map((name) => [name, process.env[name]] as const)
const originalFetch = globalThis.fetch

// bun loads .env.local, so every test starts from a clean slate and no network.
beforeEach(() => {
  for (const name of ENV_NAMES) delete process.env[name]
  globalThis.fetch = (() => Promise.reject(new Error('No network in tests'))) as unknown as typeof fetch
})
afterEach(() => {
  for (const [name, value] of originalEnv) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
  globalThis.fetch = originalFetch
})

const KEY = Buffer.from('a-secret-only-used-in-tests')
const SECRET = `whsec_${KEY.toString('base64')}`
const ID = 'msg_1'
const BODY = JSON.stringify({ event_type: 'payment.completed', data: { payment_id: 'pay_1', amount: 15000 } })

const secondsAgo = (seconds: number) => String(Math.floor(Date.now() / 1000) - seconds)
const sign = (timestamp: string, rawBody = BODY, key = KEY) =>
  `v1,${createHmac('sha256', key).update(`${ID}.${timestamp}.${rawBody}`).digest('base64')}`
const headers = (values: Record<string, string>) => (name: string) => values[name.toLowerCase()] ?? null
const svixHeaders = (timestamp = secondsAgo(0)) =>
  headers({ 'svix-id': ID, 'svix-timestamp': timestamp, 'svix-signature': sign(timestamp) })
const refusedWith = (status: number) => (error: unknown) =>
  error instanceof SumopodWebhookError && error.status === status

test('a correct svix signature is accepted', () => {
  const timestamp = secondsAgo(0)
  const input = { rawBody: BODY, id: ID, timestamp, signature: sign(timestamp), secret: SECRET }
  assert.equal(verifySvixSignature(input), true)
})

test('svix signatures that do not match are refused', () => {
  const timestamp = secondsAgo(0)
  const input = { rawBody: BODY, id: ID, timestamp, signature: sign(timestamp), secret: SECRET }
  const invalid: Partial<typeof input>[] = [
    { rawBody: BODY.replace('15000', '1') },
    { rawBody: `${BODY} ` },
    { id: 'msg_2' },
    { timestamp: secondsAgo(10) },
    { signature: sign(timestamp, BODY, Buffer.from('another key')) },
    { signature: sign(timestamp).replace('v1,', 'v2,') },
    { signature: sign(timestamp).slice(3) },
    { signature: 'v1,' },
    { signature: '' },
    { secret: 'whsec_' },
  ]
  for (const change of invalid) {
    assert.equal(verifySvixSignature({ ...input, ...change }), false, JSON.stringify(change))
  }
})

test('a svix timestamp more than five minutes off is refused', () => {
  const cases: [string, boolean][] = [
    [secondsAgo(290), true],
    [secondsAgo(-290), true],
    [secondsAgo(310), false],
    [secondsAgo(-310), false],
    ['soon', false],
  ]
  for (const [timestamp, expected] of cases) {
    const input = { rawBody: BODY, id: ID, timestamp, signature: sign(timestamp), secret: SECRET }
    assert.equal(verifySvixSignature(input), expected, timestamp)
  }
})

test('one matching svix signature among several is enough', () => {
  const timestamp = secondsAgo(0)
  const old = sign(timestamp, BODY, Buffer.from('rotated key'))
  const input = { rawBody: BODY, id: ID, timestamp, secret: SECRET }
  assert.equal(verifySvixSignature({ ...input, signature: `${old} ${sign(timestamp)}` }), true)
  assert.equal(verifySvixSignature({ ...input, signature: `${old} ${old}` }), false)
})

test('a signed webhook is parsed', async () => {
  process.env.SUMOPOD_WEBHOOK_SECRET = SECRET
  const event = await verifySumopodWebhook(BODY, svixHeaders())
  assert.equal(event.event_type, 'payment.completed')
  assert.equal(event.data.payment_id, 'pay_1')
  await assert.rejects(verifySumopodWebhook(BODY.replace('15000', '1'), svixHeaders()), refusedWith(401))
})

test('the token counts only without a signing secret', async () => {
  process.env.SUMOPOD_WEBHOOK_TOKEN = 'whtok_test'
  const withToken = headers({ 'x-webhook-token': 'whtok_test' })
  assert.equal((await verifySumopodWebhook(BODY, withToken)).event_type, 'payment.completed')
  await assert.rejects(verifySumopodWebhook(BODY, headers({ 'x-webhook-token': 'whtok_nope' })), refusedWith(401))
  await assert.rejects(verifySumopodWebhook(BODY, headers({})), refusedWith(401))

  process.env.SUMOPOD_WEBHOOK_SECRET = SECRET
  await assert.rejects(verifySumopodWebhook(BODY, withToken), refusedWith(401))
})

test('without any webhook secret everything is refused', async () => {
  await assert.rejects(verifySumopodWebhook(BODY, svixHeaders()), refusedWith(503))
  process.env.SUMOPOD_WEBHOOK_SECRET = '  '
  await assert.rejects(verifySumopodWebhook(BODY, headers({ 'x-webhook-token': '' })), refusedWith(503))
})

test('an authentic webhook without a usable event is refused', async () => {
  process.env.SUMOPOD_WEBHOOK_TOKEN = 'whtok_test'
  for (const body of ['', 'nope', 'null', '[]', '{}', '{"event_type":1}']) {
    await assert.rejects(
      verifySumopodWebhook(body, headers({ 'x-webhook-token': 'whtok_test' })),
      refusedWith(400),
      body
    )
  }
})

test('provider order: primary first, the other only when configured', () => {
  assert.deepEqual(orderProviders('fintar', { fintar: true, sumopod: true }), ['fintar', 'sumopod'])
  assert.deepEqual(orderProviders('sumopod', { fintar: true, sumopod: true }), ['sumopod', 'fintar'])
  assert.deepEqual(orderProviders('fintar', { fintar: true, sumopod: false }), ['fintar'])
  assert.deepEqual(orderProviders('sumopod', { fintar: false, sumopod: true }), ['sumopod'])
  assert.deepEqual(orderProviders('fintar', { fintar: false, sumopod: true }), ['sumopod'])

  for (const value of [undefined, '', 'fintar', 'other']) assert.equal(parsePrimaryProvider(value), 'fintar')
  assert.equal(parsePrimaryProvider(' SumoPod '), 'sumopod')
})

test('provider order follows the environment', () => {
  delete process.env.FINTAR_API_KEY
  delete process.env.SUMOPOD_API_KEY
  delete process.env.PAYMENT_PROVIDER
  assert.deepEqual(resolveProviderOrder(), [])
  process.env.SUMOPOD_API_KEY = 'key'
  // Fintar has no key here, so the configured provider is used even as fallback.
  assert.deepEqual(resolveProviderOrder(), ['sumopod'])
  process.env.PAYMENT_PROVIDER = 'sumopod'
  assert.deepEqual(resolveProviderOrder(), ['sumopod'])
  process.env.FINTAR_API_KEY = 'key'
  assert.deepEqual(resolveProviderOrder(), ['sumopod', 'fintar'])
})

function mockFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = []
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    return Response.json(body, { status })
  }) as unknown as typeof fetch
  return calls
}

const PAYMENT = {
  payment_id: 'pay_1',
  order_id: 'SAQ-00000001',
  amount: 15000,
  payment_link_url: 'https://pay.example/1',
  status: 'pending',
  expires_at: '2030-01-01T00:00:00Z',
}
const ORDER = { externalId: 'SAQ-00000001', amount: 15000 }

test('creating a payment sends the agreed request', async () => {
  process.env.SUMOPOD_API_KEY = 'key'
  process.env.SUMOPOD_BASE_URL = 'https://sandbox.example/'
  process.env.NEXT_PUBLIC_SITE_URL = 'https://app.example'
  const calls = mockFetch(200, PAYMENT)

  const transaction = await createSumopodOrder(ORDER)
  assert.equal(transaction.id, 'pay_1')
  assert.equal(transaction.qrString, null)
  assert.equal(transaction.checkoutUrl, 'https://pay.example/1')
  assert.equal(transaction.expiresAt, '2030-01-01T00:00:00.000Z')

  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://sandbox.example/api/v1/payments')
  assert.equal(new Headers(calls[0].init.headers).get('X-Api-Key'), 'key')
  assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
    order_id: 'SAQ-00000001',
    amount: 15000,
    currency: 'IDR',
    expires_in_hours: 1,
    payment_method_type_code: 'QRIS',
    success_return_url: 'https://app.example/billing?paid=1',
    cancel_return_url: 'https://app.example/billing',
  })
})

test('creating a payment fails on an error or an unusable response', async () => {
  await assert.rejects(createSumopodOrder(ORDER), /SUMOPOD_API_KEY/)
  process.env.SUMOPOD_API_KEY = 'key'
  mockFetch(422, { message: 'amount too low', request_id: 'req_1' })
  await assert.rejects(createSumopodOrder(ORDER), /SumoPod 422: amount too low \(request req_1\)/)

  const unusable = [{ payment_id: '' }, { payment_link_url: null }, { payment_link_url: 'javascript:1' }, { amount: 1 }]
  for (const change of unusable) {
    mockFetch(200, { ...PAYMENT, ...change })
    await assert.rejects(createSumopodOrder(ORDER), JSON.stringify(change))
  }
})

test('amounts from SumoPod', () => {
  const cases: [unknown, number | null][] = [
    [15000, 15000], ['15000.00', 15000], [0, 0], ['', null], ['abc', null], [null, null], [undefined, null], [[], null], [true, null],
  ]
  for (const [input, expected] of cases) assert.equal(parseSumopodAmount(input), expected, String(input))
})
