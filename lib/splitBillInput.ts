import type { ContactType } from '@/types'
import { MAX_TRANSACTION_AMOUNT } from '@/lib/constants'
import { parseContact } from '@/lib/contacts'
import { parseQuantity } from '@/lib/splitBill'

export const MAX_SPLIT_ITEMS = 100
export const MAX_SPLIT_PARTICIPANTS = 30

/** Body of POST /api/split-bill. `temp_id`s only link rows within the request. */
export interface SplitBillPayload {
  title: string
  merchant_name: string | null
  receipt_date: string | null
  notes: string | null
  subtotal: number
  tax_amount: number
  service_amount: number
  discount_amount: number
  other_fee: number
  total: number
  payer_participant_temp_id: string
  participants: {
    temp_id: string
    name: string
    contact: string | null
    contact_type: ContactType | null
    is_owner: boolean
    sort_order: number
  }[]
  items: {
    temp_id: string
    name: string
    quantity: number
    unit_price: number
    total_price: number
    sort_order: number
    participant_temp_ids: string[]
  }[]
}

export type ParsedSplitBill = { ok: true; data: SplitBillPayload } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Single-line text, trimmed and capped. */
function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Whole rupiah from 0 up to the transaction limit, or null. Missing counts as 0. */
function money(value: unknown): number | null {
  if (value === undefined || value === null) return 0
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  const rounded = Math.round(value)
  return rounded >= 0 && rounded <= MAX_TRANSACTION_AMOUNT ? rounded : null
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const ms = Date.parse(`${value}T00:00:00Z`)
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value
}

/**
 * Validate an untrusted request body. The subtotal is recomputed from the
 * items, so the stored bill is always consistent with its rows.
 */
export function parseSplitBillPayload(body: unknown): ParsedSplitBill {
  const fail = (error: string): ParsedSplitBill => ({ ok: false, error })
  if (!isRecord(body)) return fail('Data split bill tidak valid.')

  const tax_amount = money(body.tax_amount)
  const service_amount = money(body.service_amount)
  const discount_amount = money(body.discount_amount)
  const other_fee = money(body.other_fee)
  const total = money(body.total)
  if (tax_amount === null || service_amount === null || discount_amount === null || other_fee === null || total === null) {
    return fail('Ada nominal yang tidak valid. Periksa lagi angkanya.')
  }
  if (total <= 0) return fail('Total split bill harus lebih dari 0.')

  const receiptDate = body.receipt_date || null
  if (receiptDate !== null && (typeof receiptDate !== 'string' || !isCalendarDate(receiptDate))) {
    return fail('Tanggal struk tidak valid.')
  }

  if (!Array.isArray(body.participants) || body.participants.length === 0) {
    return fail('Tambahkan minimal satu orang.')
  }
  if (body.participants.length > MAX_SPLIT_PARTICIPANTS) {
    return fail(`Maksimal ${MAX_SPLIT_PARTICIPANTS} orang per split bill.`)
  }
  const participants: SplitBillPayload['participants'] = []
  const participantIds = new Set<string>()
  for (const [index, raw] of body.participants.entries()) {
    if (!isRecord(raw)) return fail('Data peserta tidak valid.')
    const temp_id = text(raw.temp_id, 64)
    const name = text(raw.name, 60)
    if (!temp_id || participantIds.has(temp_id)) return fail('Data peserta tidak valid.')
    if (!name) return fail('Setiap orang harus punya nama.')
    const contact = parseContact(typeof raw.contact === 'string' ? raw.contact : '')
    if (!contact.ok) return fail(`${name}: ${contact.error}`)
    participantIds.add(temp_id)
    participants.push({
      temp_id,
      name,
      contact: contact.contact,
      contact_type: contact.contact_type,
      is_owner: raw.is_owner === true,
      sort_order: index,
    })
  }
  if (participants.filter((p) => p.is_owner).length !== 1) {
    return fail('Kamu harus ikut tercatat sebagai peserta.')
  }

  const payerId = text(body.payer_participant_temp_id, 64)
  if (!participantIds.has(payerId)) return fail('Pilih siapa yang menalangi.')

  if (!Array.isArray(body.items) || body.items.length === 0) return fail('Tambahkan minimal satu item.')
  if (body.items.length > MAX_SPLIT_ITEMS) return fail(`Maksimal ${MAX_SPLIT_ITEMS} item per split bill.`)
  const items: SplitBillPayload['items'] = []
  const itemIds = new Set<string>()
  for (const [index, raw] of body.items.entries()) {
    if (!isRecord(raw)) return fail('Data item tidak valid.')
    const temp_id = text(raw.temp_id, 64)
    const name = text(raw.name, 120)
    if (!temp_id || itemIds.has(temp_id)) return fail('Data item tidak valid.')
    if (!name) return fail('Setiap item harus punya nama.')
    const unit_price = money(raw.unit_price)
    const total_price = money(raw.total_price)
    if (unit_price === null || total_price === null) return fail(`Harga ${name} tidak valid.`)
    const quantity = parseQuantity(raw.quantity)
    if (quantity > 99_999) return fail(`Jumlah ${name} terlalu besar.`)
    const assigned = Array.isArray(raw.participant_temp_ids) ? [...new Set(raw.participant_temp_ids)] : []
    if (assigned.length === 0) return fail(`${name} belum dibagi ke siapa pun.`)
    if (!assigned.every((id): id is string => typeof id === 'string' && participantIds.has(id))) {
      return fail(`${name} dibagi ke orang yang tidak ada di daftar.`)
    }
    itemIds.add(temp_id)
    items.push({ temp_id, name, quantity, unit_price, total_price, sort_order: index, participant_temp_ids: assigned })
  }

  const subtotal = items.reduce((sum, item) => sum + item.total_price, 0)
  if (subtotal > MAX_TRANSACTION_AMOUNT) return fail('Total item terlalu besar.')

  const merchant_name = text(body.merchant_name, 120) || null
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) || null : null

  return {
    ok: true,
    data: {
      title: text(body.title, 120) || merchant_name || 'Split bill',
      merchant_name,
      receipt_date: receiptDate,
      notes,
      subtotal,
      tax_amount,
      service_amount,
      discount_amount,
      other_fee,
      total,
      payer_participant_temp_id: payerId,
      participants,
      items,
    },
  }
}
