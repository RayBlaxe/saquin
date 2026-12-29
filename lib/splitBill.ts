/**
 * Split bill maths. Pure: shared by the builder, the detail page and the API
 * routes so every screen and message shows the same rupiah.
 */

export interface BillAmounts {
  tax_amount: number
  service_amount: number
  discount_amount: number
  other_fee: number
}

export interface PersonShareItem {
  itemId: string
  name: string
  amount: number
  /** How many people share this item, including this person. */
  sharedBy: number
}

export interface PersonShare {
  participantId: string
  /** Sum of `items`. */
  subtotal: number
  /** This person's part of tax, service, other fees and discount. Negative when the discount wins. */
  adjustments: number
  /** subtotal + adjustments */
  total: number
  items: PersonShareItem[]
}

export interface SplitResult {
  perParticipant: PersonShare[]
  totalAssigned: number
  /** bill.total − totalAssigned. Zero once every item has someone. */
  difference: number
}

function toRupiah(value: number): number {
  const rounded = Math.round(Number(value))
  // `|| 0` also turns -0 into 0.
  return Number.isFinite(rounded) ? rounded || 0 : 0
}

/**
 * Split a whole-rupiah amount by weight with the largest-remainder method: the
 * parts always add up to `amount` exactly. Equal weights when they sum to zero.
 * BigInt because amount × weight can exceed the safe integer range.
 */
export function allocateByWeight(amount: number, weights: number[]): number[] {
  if (weights.length === 0) return []
  const whole = toRupiah(amount)
  const sign = whole < 0 ? -1 : 1
  const pool = BigInt(Math.abs(whole))

  let parts = weights.map((w) => BigInt(Math.max(toRupiah(w), 0)))
  let weightSum = parts.reduce((sum, w) => sum + w, BigInt(0))
  if (weightSum === BigInt(0)) {
    parts = weights.map(() => BigInt(1))
    weightSum = BigInt(weights.length)
  }

  const shares = parts.map((w) => Number((pool * w) / weightSum))
  const remainders = parts.map((w) => (pool * w) % weightSum)
  const leftover = Math.abs(whole) - shares.reduce((sum, s) => sum + s, 0)

  const byRemainder = parts
    .map((_, i) => i)
    .sort((a, b) =>
      remainders[a] === remainders[b] ? a - b : remainders[a] > remainders[b] ? -1 : 1
    )
  for (let k = 0; k < leftover; k += 1) shares[byRemainder[k]] += 1

  return shares.map((s) => s * sign || 0)
}

/** What the bill should come to: items + tax + service + other − discount. */
export function computeBillTotal(subtotal: number, amounts: BillAmounts): number {
  return (
    toRupiah(subtotal) +
    toRupiah(amounts.tax_amount) +
    toRupiah(amounts.service_amount) +
    toRupiah(amounts.other_fee) -
    toRupiah(amounts.discount_amount)
  )
}

/**
 * Who owes what. Each item is shared equally by the people assigned to it.
 * Everything between the items and `bill.total` (tax, service, other fees,
 * discount, and any gap left by a hand-typed total) is spread in proportion to
 * each person's items, so with every item assigned the totals add up to
 * `bill.total` exactly.
 */
export function computeSplit(
  bill: { total: number },
  participants: { id: string }[],
  items: { id: string; name: string; total_price: number }[],
  shares: { item_id: string; participant_id: string }[]
): SplitResult {
  const total = toRupiah(bill.total)
  const people = participants.map<PersonShare>((p) => ({
    participantId: p.id,
    subtotal: 0,
    adjustments: 0,
    total: 0,
    items: [],
  }))

  let itemsTotal = 0
  let hasAssignedItem = false
  for (const item of items) {
    const price = toRupiah(item.total_price)
    itemsTotal += price
    const assigned = new Set(shares.filter((s) => s.item_id === item.id).map((s) => s.participant_id))
    const sharers = people.filter((p) => assigned.has(p.participantId))
    if (sharers.length > 0) hasAssignedItem = true
    const amounts = allocateByWeight(price, sharers.map(() => 1))
    sharers.forEach((person, i) => {
      person.subtotal += amounts[i]
      person.items.push({ itemId: item.id, name: item.name, amount: amounts[i], sharedBy: sharers.length })
    })
  }

  const assignedSubtotal = people.reduce((sum, p) => sum + p.subtotal, 0)
  // With nothing assigned yet nobody owes tax/service; the whole bill stays in
  // `difference` until at least one item has someone. Otherwise fees follow
  // each person's subtotal (equal weights only for an assigned free item).
  const adjustmentPool = hasAssignedItem ? Math.max(total - itemsTotal, -assignedSubtotal) : 0
  const adjustments = hasAssignedItem
    ? allocateByWeight(adjustmentPool, people.map((p) => p.subtotal))
    : people.map(() => 0)
  people.forEach((person, i) => {
    person.adjustments = adjustments[i]
    person.total = person.subtotal + adjustments[i]
  })

  const totalAssigned = people.reduce((sum, p) => sum + p.total, 0)
  return { perParticipant: people, totalAssigned, difference: total - totalAssigned }
}

/**
 * Read a rupiah amount from a receipt: "25.000", "Rp 25,000.00" and "25.000,-"
 * are all 25000. A separator followed by one or two final digits is a decimal.
 */
export function parseReceiptAmount(value: unknown): number {
  if (typeof value === 'number') return toRupiah(value)
  if (typeof value !== 'string') return 0
  const negative = /^\s*(rp\.?\s*)?[-(]/i.test(value)
  const cleaned = value.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '')
  const whole = cleaned.replace(/[.,]\d{1,2}$/, '').replace(/[.,]/g, '')
  const amount = toRupiah(Number(whole))
  return negative ? -amount || 0 : amount
}

/** Quantities may be fractional ("1,5" kg). Falls back to 1. */
export function parseQuantity(value: unknown): number {
  const raw =
    typeof value === 'string' ? Number(value.replace(',', '.').replace(/[^\d.]/g, '')) : Number(value)
  if (!Number.isFinite(raw) || raw <= 0) return 1
  return Math.max(Math.round(raw * 100) / 100, 0.01)
}
