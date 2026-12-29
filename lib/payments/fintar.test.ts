import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import { verifyFintarWebhook } from '@/lib/payments/fintar'

function sign(secret: string | Buffer, timestamp: number, body: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')
}

function header(timestamp: number, ...sigs: string[]): string {
  return [`t=${timestamp}`, ...sigs.map((s) => `v1=${s}`)].join(',')
}

test('Fintar webhook: literal secret, rotated secrets, and whsec_ decoded form', () => {
  const body = JSON.stringify({ id: 'evt_1', type: 'payment.paid', data: {} })
  const now = Math.floor(Date.now() / 1000)
  const plain = 'secret-abc'
  assert.equal(verifyFintarWebhook(body, header(now, sign(plain, now, body)), plain), true)
  // Two v1 entries during rotation: the old one is enough.
  assert.equal(verifyFintarWebhook(body, header(now, sign('old', now, body), sign(plain, now, body)), plain), true)
  assert.equal(verifyFintarWebhook(body, header(now, sign('other', now, body)), plain), false)

  const key = Buffer.from('0123456789abcdef0123456789abcdef')
  const whsec = `whsec_${key.toString('base64')}`
  assert.equal(verifyFintarWebhook(body, header(now, sign(whsec, now, body)), whsec), true)
  assert.equal(verifyFintarWebhook(body, header(now, sign(key, now, body)), whsec), true)
})

test('Fintar webhook: tampered body and stale timestamp are refused', () => {
  const body = '{"id":"evt_1","type":"payment.paid"}'
  const now = Math.floor(Date.now() / 1000)
  const secret = 'secret-abc'
  assert.equal(verifyFintarWebhook(body + ' ', header(now, sign(secret, now, body)), secret), false)
  assert.equal(verifyFintarWebhook(body, header(now - 301, sign(secret, now - 301, body)), secret), false)
  assert.equal(verifyFintarWebhook(body, null, secret), false)
  assert.equal(verifyFintarWebhook(body, header(now, sign(secret, now, body)), ''), false)
})
