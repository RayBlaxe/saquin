// Run with: bun test lib
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { detectContactType, formatSplitMessage, normalizeWhatsApp, parseContact, waLink } from '@/lib/contacts'
import { formatRupiah } from '@/lib/formatters'
import { allocateByWeight, computeSplit, parseQuantity, parseReceiptAmount } from '@/lib/splitBill'
import { parseSplitBillPayload } from '@/lib/splitBillInput'

const people = (...ids: string[]) => ids.map((id) => ({ id }))
const item = (id: string, total_price: number) => ({ id, name: id, total_price })
const share = (item_id: string, ...ids: string[]) => ids.map((participant_id) => ({ item_id, participant_id }))
const totals = (result: ReturnType<typeof computeSplit>) => result.perParticipant.map((p) => p.total)

test('an item shared by two people is split equally', () => {
  const result = computeSplit({ total: 50000 }, people('a', 'b'), [item('x', 50000)], share('x', 'a', 'b'))
  assert.deepEqual(totals(result), [25000, 25000])
  assert.equal(result.perParticipant[0].items[0].sharedBy, 2)
  assert.equal(result.difference, 0)
})

test('tax and service follow each subtotal', () => {
  // 100.000 of items + 15.000 tax & service
  const result = computeSplit(
    { total: 115000 },
    people('a', 'b'),
    [item('x', 75000), item('y', 25000)],
    [...share('x', 'a'), ...share('y', 'b')]
  )
  assert.deepEqual(result.perParticipant.map((p) => p.adjustments), [11250, 3750])
  assert.deepEqual(totals(result), [86250, 28750])
})

test('a discount is spread proportionally and never goes negative', () => {
  const items = [item('x', 60000), item('y', 40000)]
  const shares = [...share('x', 'a'), ...share('y', 'b')]
  assert.deepEqual(totals(computeSplit({ total: 80000 }, people('a', 'b'), items, shares)), [48000, 32000])
  assert.deepEqual(totals(computeSplit({ total: 1 }, people('a', 'b'), items, shares)), [1, 0])
})

test('rounding never loses a rupiah', () => {
  const result = computeSplit({ total: 100000 }, people('a', 'b', 'c'), [item('x', 100000)], share('x', 'a', 'b', 'c'))
  assert.deepEqual(totals(result), [33334, 33333, 33333])
})

test('a person without items stays listed at zero', () => {
  const result = computeSplit({ total: 11000 }, people('a', 'b'), [item('x', 10000)], share('x', 'a'))
  assert.deepEqual(totals(result), [11000, 0])
  assert.deepEqual(result.perParticipant[1].items, [])
})

test('with nothing assigned yet, nobody owes anything (fees included)', () => {
  const result = computeSplit(
    { total: 85800 },
    people('a', 'b', 'c'),
    [item('x', 28000), item('y', 40000), item('z', 10000)],
    []
  )
  assert.deepEqual(totals(result), [0, 0, 0])
  assert.deepEqual(result.perParticipant.map((p) => p.adjustments), [0, 0, 0])
  assert.equal(result.difference, 85800)
})

test('with only free items the fees are split equally', () => {
  const result = computeSplit({ total: 10001 }, people('a', 'b'), [item('x', 0)], share('x', 'a'))
  assert.deepEqual(totals(result), [5001, 5000])
})

test('unassigned items show up as the difference', () => {
  const result = computeSplit(
    { total: 30000 },
    people('a', 'b'),
    [item('x', 10000), item('y', 20000)],
    share('x', 'a')
  )
  assert.equal(result.difference, 20000)
})

test('random bills always add up exactly', () => {
  let seed = 42
  const random = (max: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed % max
  }
  for (let run = 0; run < 5000; run += 1) {
    const participants = people(...Array.from({ length: 1 + random(9) }, (_, i) => `p${i}`))
    const items = Array.from({ length: 1 + random(15) }, (_, i) => item(`i${i}`, random(500000)))
    const shares = items.flatMap((it) => {
      const picked = participants.filter(() => random(2) === 1)
      return share(it.id, ...(picked.length ? picked : [participants[0]]).map((p) => p.id))
    })
    const itemsTotal = items.reduce((sum, it) => sum + it.total_price, 0)
    const total = Math.max(1, itemsTotal + random(200000) - 100000)
    const result = computeSplit({ total }, participants, items, shares)

    assert.equal(result.totalAssigned, total)
    assert.equal(result.difference, 0)
    for (const p of result.perParticipant) {
      assert.ok(Number.isInteger(p.total) && p.total >= 0)
      assert.equal(p.items.reduce((sum, it) => sum + it.amount, 0) + p.adjustments, p.total)
    }
  }
})

test('allocation stays exact beyond the safe integer range', () => {
  const parts = allocateByWeight(9_999_999_999_999, [9_999_999_999_999, 1, 3])
  assert.equal(parts.reduce((sum, p) => sum + p, 0), 9_999_999_999_999)
})

test('receipt amounts and quantities', () => {
  const amounts: [unknown, number][] = [
    ['25.000', 25000], ['Rp 25,000.00', 25000], ['25.000,-', 25000], ['1.250.000', 1250000],
    ['-5.000', -5000], ['(5.000)', -5000], [25000.4, 25000], ['', 0], [null, 0], ['abc', 0],
  ]
  for (const [input, expected] of amounts) assert.equal(parseReceiptAmount(input), expected, String(input))
  assert.equal(parseQuantity('1,5'), 1.5)
  assert.equal(parseQuantity('2x'), 2)
  assert.equal(parseQuantity(0), 1)
})

test('WhatsApp numbers', () => {
  const cases: [string, string | null][] = [
    ['0812-3456-7890', '6281234567890'],
    ['+62 812 3456 7890', '6281234567890'],
    ['+62 0812 3456 7890', '6281234567890'],
    ['81234567890', '6281234567890'],
    ['6281234567890', '6281234567890'],
    ['+81 90 1234 5678', null],
    ['0812', null],
    ['12345678901', null],
    ['0812345678901234567', null],
    ['budi', null],
    ['', null],
  ]
  for (const [input, expected] of cases) assert.equal(normalizeWhatsApp(input), expected, input)
})

test('contact detection', () => {
  assert.equal(detectContactType('budi@gmail.com'), 'email')
  assert.equal(detectContactType('budi@'), null)
  assert.equal(detectContactType('0812 3456 7890'), 'whatsapp')
  assert.deepEqual(parseContact('  '), { ok: true, contact: null, contact_type: null })
  assert.deepEqual(parseContact('Budi@Gmail.com'), { ok: true, contact: 'budi@gmail.com', contact_type: 'email' })
  assert.equal(parseContact('0812').ok, false)
  assert.equal(waLink('+62 812', 'a & b'), 'https://wa.me/62812?text=a%20%26%20b')
})

test('the message follows the agreed format', () => {
  const message = formatSplitMessage({
    name: 'Budi',
    merchant: 'Warung Sate',
    date: null,
    share: {
      items: [
        { itemId: '1', name: 'Sate', amount: 25000, sharedBy: 1 },
        { itemId: '2', name: 'Es teh', amount: 5000, sharedBy: 2 },
      ],
      adjustments: 3000,
      total: 33000,
    },
    billTotal: 150000,
    participantCount: 4,
    payerName: null,
    notes: 'BCA 123 a.n. Ani',
  })
  assert.equal(
    message,
    [
      'Halo Budi 👋',
      'Ini rincian patungan Warung Sate:',
      '',
      // formatRupiah: whether "Rp" is followed by a space depends on the runtime's ICU data.
      `Sate — ${formatRupiah(25000)}`,
      `Es teh (dibagi 2) — ${formatRupiah(5000)}`,
      `Pajak & layanan — ${formatRupiah(3000)} (dialokasikan)`,
      '',
      `Total tagihanmu: ${formatRupiah(33000)}`,
      `Total patungan: ${formatRupiah(150000)} (4 orang)`,
      '',
      'Transfer ke aku ya, makasih 🙏',
      'BCA 123 a.n. Ani',
      'Dicatat pakai SaquIn',
    ].join('\n')
  )
})

test('payload validation', () => {
  const valid = {
    title: 'Makan',
    total: 11000,
    tax_amount: 1000,
    subtotal: 999,
    receipt_date: '2026-12-28',
    payer_participant_temp_id: 'me',
    participants: [
      { temp_id: 'me', name: 'Kamu', is_owner: true },
      { temp_id: 'b', name: 'Budi', contact: '0812 3456 7890' },
    ],
    items: [{ temp_id: 'i', name: 'Nasi', quantity: 1, unit_price: 10000, total_price: 10000, participant_temp_ids: ['b', 'b'] }],
  }
  const parsed = parseSplitBillPayload(valid)
  assert.ok(parsed.ok)
  assert.equal(parsed.data.subtotal, 10000)
  assert.equal(parsed.data.participants[1].contact, '6281234567890')
  assert.deepEqual(parsed.data.items[0].participant_temp_ids, ['b'])

  const invalid: unknown[] = [
    null,
    { ...valid, total: 0 },
    { ...valid, tax_amount: -1 },
    { ...valid, receipt_date: '2026-02-31' },
    { ...valid, payer_participant_temp_id: 'x' },
    { ...valid, participants: [{ temp_id: 'b', name: 'Budi' }] },
    { ...valid, items: [] },
    { ...valid, items: [{ ...valid.items[0], participant_temp_ids: [] }] },
    { ...valid, items: [{ ...valid.items[0], participant_temp_ids: ['x'] }] },
  ]
  for (const body of invalid) assert.equal(parseSplitBillPayload(body).ok, false, JSON.stringify(body))
})
