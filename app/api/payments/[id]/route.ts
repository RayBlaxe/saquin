import { NextRequest, NextResponse } from 'next/server'
import { findOrder, reconcileOrder, toCheckoutOrder } from '@/lib/payments/orders'
import { getSupabaseServer } from '@/lib/supabase/server'

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// GET: Status satu order milik sendiri. `?refresh=1` menanyakan langsung ke Fintar.
// Order SumoPod selalu dibaca dari database: hanya webhook yang mengubahnya.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = await getSupabaseServer()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    let order = UUID_PATTERN.test(id) ? await findOrder('id', id, user.id) : null
    if (!order) {
      return NextResponse.json({ error: 'Pembayaran tidak ditemukan.' }, { status: 404 })
    }

    if (request.nextUrl.searchParams.get('refresh') === '1') {
      order = await reconcileOrder(order)
    }
    return NextResponse.json({ ...toCheckoutOrder(order), paidAt: order.paid_at })
  } catch (error) {
    console.error('[payments/id]', error)
    return NextResponse.json({ error: 'Gagal mengecek status pembayaran. Coba lagi.' }, { status: 500 })
  }
}
