import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { enforceAiQuota } from '@/lib/aiQuota'
import { GEMINI_API_KEY } from '@/lib/supabase/config'
import { sanitizeTransactionDate } from '@/lib/formatters'
import { computeBillTotal, parseQuantity, parseReceiptAmount } from '@/lib/splitBill'
import { MAX_SPLIT_ITEMS } from '@/lib/splitBillInput'
import { authorizeSplitBill } from '@/lib/splitBillServer'
import type { SplitBillScanResult } from '@/types'

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
])
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const UNREADABLE_ERROR =
  'Gagal membaca struk. Coba foto ulang dengan pencahayaan lebih terang dan struk terlihat utuh.'

const PROMPT = `Kamu membaca foto struk restoran, kafe, atau toko di Indonesia untuk dibagi ke beberapa orang.
Kembalikan HANYA JSON dengan struktur:
{
  "merchant_name": string or null,
  "receipt_date": string or null (format YYYY-MM-DD, null jika tidak tertera jelas),
  "items": [{ "name": string, "quantity": number, "unit_price": number, "total_price": number }],
  "subtotal": number,
  "tax": number (PB1, PPN, atau pajak lain),
  "service": number (service charge),
  "discount": number (total diskon, voucher, atau promo, ditulis positif),
  "other": number (biaya lain: kemasan, ongkir, pembulatan, tip),
  "total": number (total akhir yang harus dibayar)
}
Aturan:
- Semua nominal dalam rupiah sebagai angka bulat tanpa titik atau koma pemisah. "25.000" ditulis 25000.
- total_price adalah harga satu baris (quantity x unit_price) persis seperti di struk.
- Tambahan atau topping berbayar menjadi item sendiri. Baris diskon masuk ke "discount", bukan ke "items".
- Baris subtotal, pajak, service, total, uang tunai, dan kembalian bukan item.
- Isi 0 untuk pajak, service, diskon, atau biaya lain yang tidak ada, dan untuk pajak yang sudah termasuk di harga item.
- Jangan mengarang item yang tidak terbaca.
Jika gambar bukan struk/nota, kembalikan { "error": "Bukan struk yang valid" }.`

function toText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** Turn a partial or messy model response into whole, non-negative rupiah. */
function normalizeScan(data: Record<string, unknown>, todayStr: string): SplitBillScanResult {
  const rows = Array.isArray(data.items) ? data.items : []
  const items: SplitBillScanResult['items'] = []
  let negativeLines = 0

  for (const row of rows.slice(0, MAX_SPLIT_ITEMS)) {
    if (!row || typeof row !== 'object') continue
    const raw = row as Record<string, unknown>
    const name = toText(raw.name, 120)
    const quantity = parseQuantity(raw.quantity)
    const unitPrice = parseReceiptAmount(raw.unit_price)
    const totalPrice = parseReceiptAmount(raw.total_price) || Math.round(quantity * unitPrice)
    if (totalPrice < 0) {
      negativeLines += -totalPrice
      continue
    }
    if (!name && totalPrice === 0) continue
    items.push({
      name: name || 'Item tanpa nama',
      quantity,
      unit_price: unitPrice > 0 ? unitPrice : Math.round(totalPrice / quantity),
      total_price: totalPrice,
    })
  }

  const tax = Math.max(parseReceiptAmount(data.tax), 0)
  const service = Math.max(parseReceiptAmount(data.service), 0)
  // "Pembulatan" can be negative on the receipt; a negative fee is a discount here.
  const otherRaw = parseReceiptAmount(data.other)
  const other = Math.max(otherRaw, 0)
  const discount = (Math.abs(parseReceiptAmount(data.discount)) || negativeLines) + Math.max(-otherRaw, 0)
  const itemsTotal = items.reduce((sum, item) => sum + item.total_price, 0)
  const computed = computeBillTotal(itemsTotal, {
    tax_amount: tax,
    service_amount: service,
    discount_amount: discount,
    other_fee: other,
  })
  const total = parseReceiptAmount(data.total)

  return {
    merchant_name: toText(data.merchant_name, 120) || null,
    receipt_date:
      typeof data.receipt_date === 'string' && data.receipt_date.trim()
        ? sanitizeTransactionDate(data.receipt_date, todayStr)
        : null,
    items,
    subtotal: Math.max(parseReceiptAmount(data.subtotal), 0) || itemsTotal,
    tax,
    service,
    discount,
    other,
    total: total > 0 ? total : Math.max(computed, 0),
  }
}

export async function POST(request: NextRequest) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied

    const formData = await request.formData().catch(() => null)
    const rawFile = formData?.get('image')
    if (!rawFile || !(rawFile instanceof File)) {
      return NextResponse.json({ error: 'Foto struk belum dipilih.' }, { status: 400 })
    }

    const mimeType = (rawFile.type || '').toLowerCase()
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: 'Format gambar tidak didukung. Gunakan JPG, PNG, WEBP, atau HEIC.' },
        { status: 400 }
      )
    }
    if (rawFile.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran gambar melebihi batas maksimal 5MB.' },
        { status: 413 }
      )
    }

    const overQuota = await enforceAiQuota(access.user.id, 'split_scan')
    if (overQuota) return overQuota

    const base64 = Buffer.from(await rawFile.arrayBuffer()).toString('base64')
    const todayStr = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' })

    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY })
    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [{
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: base64 } },
          { text: `${PROMPT}\nHari ini: ${todayStr}.` },
        ],
      }],
      config: { responseMimeType: 'application/json' },
    })

    let data: unknown
    try {
      // Gemini sometimes wraps JSON in a markdown fence despite the config.
      const cleaned = (result.text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
      data = JSON.parse(cleaned)
    } catch {
      return NextResponse.json({ error: UNREADABLE_ERROR }, { status: 422 })
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return NextResponse.json({ error: UNREADABLE_ERROR }, { status: 422 })
    }
    if ('error' in data && data.error) {
      return NextResponse.json(
        { error: 'Gambar ini sepertinya bukan struk. Coba foto struknya dengan jelas.' },
        { status: 422 }
      )
    }

    const scan = normalizeScan(data as Record<string, unknown>, todayStr)
    if (scan.items.length === 0) {
      return NextResponse.json({ error: UNREADABLE_ERROR }, { status: 422 })
    }
    return NextResponse.json(scan)
  } catch (error) {
    console.error('[split-bill/scan]', error)
    return NextResponse.json(
      { error: 'Terjadi kendala saat memindai struk. Coba lagi beberapa saat.' },
      { status: 500 }
    )
  }
}
