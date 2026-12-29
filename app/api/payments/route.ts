import { NextRequest, NextResponse } from 'next/server'
import { PAYMENT_NOT_CONFIGURED_MESSAGE, isInternalEmail, isValidEmail } from '@/lib/billing'
import { hasActiveEntitlement } from '@/lib/entitlements'
import { createOrder, findReusableOrder, type PaymentOrderRow } from '@/lib/payments/orders'
import { isPaymentConfigured } from '@/lib/payments/providers'
import { getSupabaseServer } from '@/lib/supabase/server'

const CREATE_FAILED_MESSAGE = 'Gagal membuat pembayaran QRIS. Coba lagi sebentar lagi.'

function orderResponse(order: PaymentOrderRow) {
  if (order.status === 'paid') return NextResponse.json({ entitled: true })
  return NextResponse.json({
    orderId: order.id,
    provider: order.provider,
    amount: order.amount,
    // Null for SumoPod: those orders are paid at checkoutUrl.
    qrString: order.qr_string,
    checkoutUrl: order.checkout_url,
    expiresAt: order.expires_at,
    status: order.status,
  })
}

// POST: Buat order QRIS baru, atau kembalikan order yang masih bisa dibayar.
// Harga selalu dari server; satu-satunya isi body yang dibaca adalah `email`.
export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServer()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (await hasActiveEntitlement(user.id)) {
      return NextResponse.json({ entitled: true })
    }
    if (!isPaymentConfigured()) {
      return NextResponse.json({ error: PAYMENT_NOT_CONFIGURED_MESSAGE }, { status: 503 })
    }

    const body = await request.json().catch(() => null)
    const bodyEmail = typeof body?.email === 'string' ? body.email.trim() : ''
    if (bodyEmail && !isValidEmail(bodyEmail)) {
      return NextResponse.json({ error: 'Format email belum benar. Periksa lagi ya.' }, { status: 422 })
    }

    const { order: reusable, latestId } = await findReusableOrder(user.id)
    if (reusable) return orderResponse(reusable)

    const { data: profile } = await supabase
      .from('profiles')
      .select('username, email')
      .eq('id', user.id)
      .maybeSingle()
    const profileEmail = profile?.email && !isInternalEmail(profile.email) ? profile.email : ''
    const customerEmail = bodyEmail || profileEmail
    if (!customerEmail) {
      return NextResponse.json({ error: 'Email diperlukan untuk bukti pembayaran.' }, { status: 422 })
    }

    const order = await createOrder({
      userId: user.id,
      latestId,
      customerName: profile?.username || 'Pengguna SaquIn',
      customerEmail,
    })
    if (!order) {
      return NextResponse.json({ error: CREATE_FAILED_MESSAGE }, { status: 502 })
    }
    return orderResponse(order)
  } catch (error) {
    console.error('[payments]', error)
    return NextResponse.json({ error: CREATE_FAILED_MESSAGE }, { status: 500 })
  }
}
