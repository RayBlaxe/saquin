import { NextRequest, NextResponse } from 'next/server'
import { formatSplitSubject, isValidEmail } from '@/lib/contacts'
import { authorizeSplitBill, loadSplitBill, readJsonObject, splitBillNotFound } from '@/lib/splitBillServer'
import { buildSplitPeople, splitBillName } from '@/lib/splitBillView'

const RATE_LIMIT_MS = 10_000
/** Last send per participant. In memory, so the limit is per server instance. */
const lastSentAt = new Map<string, number>()

/** Email one participant their bill through Resend. Body: `{ participantId }`. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const access = await authorizeSplitBill()
    if (access.denied) return access.denied

    const { id } = await params
    const { participantId } = await readJsonObject(request)
    const detail = await loadSplitBill(access.supabase, access.user.id, id)
    if (!detail) return splitBillNotFound()

    const person = buildSplitPeople(detail).find((p) => p.participant.id === participantId)
    if (!person) return NextResponse.json({ error: 'Peserta tidak ditemukan.' }, { status: 404 })
    const { contact, contact_type } = person.participant
    if (contact_type !== 'email' || !contact || !isValidEmail(contact)) {
      return NextResponse.json({ error: 'Peserta ini belum punya email yang valid.' }, { status: 422 })
    }
    if (!person.message) {
      return NextResponse.json({ error: 'Peserta ini tidak punya tagihan.' }, { status: 422 })
    }

    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) return NextResponse.json({ error: 'EMAIL_NOT_CONFIGURED' }, { status: 503 })

    const now = Date.now()
    for (const [key, sentAt] of lastSentAt) {
      if (now - sentAt >= RATE_LIMIT_MS) lastSentAt.delete(key)
    }
    const key = person.participant.id
    if (lastSentAt.has(key)) {
      return NextResponse.json(
        { error: 'Email baru saja dikirim. Tunggu sebentar sebelum mengirim lagi.' },
        { status: 429 }
      )
    }
    // Reserved before the request so a double tap can't send twice.
    lastSentAt.set(key, now)

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || 'SaquIn <onboarding@resend.dev>',
          to: [contact],
          subject: formatSplitSubject(splitBillName(detail.bill)),
          text: person.message,
        }),
        signal: AbortSignal.timeout(15_000),
      })
      if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`)
    } catch (error) {
      lastSentAt.delete(key)
      console.error('[split-bill/send-email]', error)
      return NextResponse.json({ error: 'Email gagal dikirim. Coba lagi beberapa saat.' }, { status: 502 })
    }

    return NextResponse.json({ sent: true })
  } catch (error) {
    console.error('[split-bill/send-email]', error)
    return NextResponse.json({ error: 'Terjadi kendala saat mengirim email.' }, { status: 500 })
  }
}
