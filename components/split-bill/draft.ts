import { allocateByWeight, computeBillTotal, computeSplit, parseQuantity, type SplitResult } from '@/lib/splitBill'
import type { SplitBillPayload } from '@/lib/splitBillInput'
import type { ContactType, SplitBillScanResult } from '@/types'

/** The builder's form state. Money fields hold raw digits, as typed. */
export interface DraftItem {
  id: string
  name: string
  quantity: string
  unitPrice: string
  totalPrice: string
  /** Ids of the people sharing this item. */
  assigned: string[]
}

export interface DraftPerson {
  id: string
  name: string
  contact: string | null
  contactType: ContactType | null
}

export interface SplitDraft {
  merchant: string
  date: string
  items: DraftItem[]
  tax: string
  service: string
  discount: string
  other: string
  /** Hand-typed total; null follows the items and fees. */
  totalOverride: string | null
  /** Total printed on the scanned receipt, to compare against. */
  receiptTotal: number | null
  people: DraftPerson[]
  payerId: string
  notes: string
}

export type FeeKey = 'tax' | 'service' | 'discount' | 'other'

export const OWNER_ID = 'owner'
export const OWNER_NAME = 'Kamu'

let idCounter = 0
const nextId = (prefix: string) => `${prefix}${(idCounter += 1)}`

export function createDraft(today: string): SplitDraft {
  return {
    merchant: '',
    date: today,
    items: [],
    tax: '',
    service: '',
    discount: '',
    other: '',
    totalOverride: null,
    receiptTotal: null,
    people: [{ id: OWNER_ID, name: OWNER_NAME, contact: null, contactType: null }],
    payerId: OWNER_ID,
    notes: '',
  }
}

export function createItem(values: Partial<Omit<DraftItem, 'id'>> = {}): DraftItem {
  return {
    id: nextId('item'),
    name: '',
    quantity: '1',
    unitPrice: '',
    totalPrice: '',
    assigned: [OWNER_ID],
    ...values,
  }
}

export function createPerson(values: Omit<DraftPerson, 'id'>): DraftPerson {
  return { id: nextId('person'), ...values }
}

/** Amount → digits for an input. Zero reads as an empty field. */
const digits = (amount: number) => (amount > 0 ? String(Math.round(amount)) : '')

export function applyScan(draft: SplitDraft, scan: SplitBillScanResult, today: string): SplitDraft {
  return {
    ...draft,
    merchant: scan.merchant_name ?? draft.merchant,
    date: scan.receipt_date && scan.receipt_date <= today ? scan.receipt_date : draft.date,
    items: scan.items.map((item) =>
      createItem({
        name: item.name,
        quantity: String(item.quantity).replace('.', ','),
        unitPrice: digits(item.unit_price),
        totalPrice: String(item.total_price),
      })
    ),
    tax: digits(scan.tax),
    service: digits(scan.service),
    discount: digits(scan.discount),
    other: digits(scan.other),
    totalOverride: null,
    receiptTotal: scan.total > 0 ? scan.total : null,
  }
}

/** Quantity and unit price drive the row total; editing the total works back to the unit price. */
export function editItem(
  item: DraftItem,
  field: 'name' | 'quantity' | 'unitPrice' | 'totalPrice',
  value: string
): DraftItem {
  const next = { ...item, [field]: value }
  if (field === 'quantity' || field === 'unitPrice') {
    if (next.unitPrice) next.totalPrice = String(Math.round(parseQuantity(next.quantity) * Number(next.unitPrice)))
  } else if (field === 'totalPrice') {
    next.unitPrice = value ? String(Math.round(Number(value) / parseQuantity(next.quantity))) : ''
  }
  return next
}

/** "3x Es teh" as three rows of one, so each can go to a different person. */
export function splitItemByPortion(item: DraftItem): DraftItem[] {
  const count = parseQuantity(item.quantity)
  const prices = allocateByWeight(Number(item.totalPrice), Array.from({ length: count }, () => 1))
  return prices.map((price) =>
    createItem({
      name: item.name,
      unitPrice: String(price),
      totalPrice: String(price),
      assigned: item.assigned,
    })
  )
}

export function canSplitByPortion(item: DraftItem): boolean {
  const count = parseQuantity(item.quantity)
  return Number.isInteger(count) && count >= 2 && count <= 20
}

export function removePerson(draft: SplitDraft, id: string): SplitDraft {
  return {
    ...draft,
    people: draft.people.filter((p) => p.id !== id),
    payerId: draft.payerId === id ? OWNER_ID : draft.payerId,
    items: draft.items.map((item) => ({ ...item, assigned: item.assigned.filter((p) => p !== id) })),
  }
}

export interface DraftTotals {
  subtotal: number
  /** Items + fees − discount. */
  computed: number
  /** What will be split: the hand-typed total, or `computed`. */
  total: number
}

export function getDraftTotals(draft: SplitDraft): DraftTotals {
  const subtotal = draft.items.reduce((sum, item) => sum + Number(item.totalPrice), 0)
  const computed = computeBillTotal(subtotal, {
    tax_amount: Number(draft.tax),
    service_amount: Number(draft.service),
    discount_amount: Number(draft.discount),
    other_fee: Number(draft.other),
  })
  return {
    subtotal,
    computed,
    total: draft.totalOverride === null ? computed : Number(draft.totalOverride),
  }
}

export function getUnassignedCount(draft: SplitDraft): number {
  return draft.items.filter((item) => item.assigned.length === 0).length
}

export function splitDraft(draft: SplitDraft): SplitResult {
  return computeSplit(
    { total: getDraftTotals(draft).total },
    draft.people,
    draft.items.map((item) => ({ id: item.id, name: item.name, total_price: Number(item.totalPrice) })),
    draft.items.flatMap((item) => item.assigned.map((id) => ({ item_id: item.id, participant_id: id })))
  )
}

/** Rows the user added but never filled in. */
export function isBlankItem(item: DraftItem): boolean {
  return !item.name.trim() && !item.totalPrice
}

/** First problem on the receipt step, or '' when it's ready. Blank rows are ignored. */
export function validateReceipt(draft: SplitDraft, today: string): string {
  const items = draft.items.filter((item) => !isBlankItem(item))
  if (items.length === 0) return 'Tambahkan minimal satu item dulu.'
  const unnamed = items.findIndex((item) => !item.name.trim())
  if (unnamed >= 0) return 'Ada item yang belum punya nama.'
  const unpriced = items.find((item) => !item.totalPrice)
  if (unpriced) return `Harga ${unpriced.name.trim()} belum diisi.`
  if (draft.date > today) return 'Tanggal struk tidak boleh di masa depan.'
  if (getDraftTotals(draft).total <= 0) return 'Total harus lebih dari Rp 0. Cek lagi harga atau diskonnya.'
  return ''
}

export function toPayload(draft: SplitDraft): SplitBillPayload {
  const { subtotal, total } = getDraftTotals(draft)
  const merchant = draft.merchant.trim()
  return {
    title: merchant || 'Split bill',
    merchant_name: merchant || null,
    receipt_date: draft.date || null,
    notes: draft.notes.trim() || null,
    subtotal,
    tax_amount: Number(draft.tax),
    service_amount: Number(draft.service),
    discount_amount: Number(draft.discount),
    other_fee: Number(draft.other),
    total,
    payer_participant_temp_id: draft.payerId,
    participants: draft.people.map((person, index) => ({
      temp_id: person.id,
      name: person.name,
      contact: person.contact,
      contact_type: person.contactType,
      is_owner: person.id === OWNER_ID,
      sort_order: index,
    })),
    items: draft.items.map((item, index) => ({
      temp_id: item.id,
      name: item.name.trim(),
      quantity: parseQuantity(item.quantity),
      unit_price: Number(item.unitPrice),
      total_price: Number(item.totalPrice),
      sort_order: index,
      participant_temp_ids: item.assigned,
    })),
  }
}
