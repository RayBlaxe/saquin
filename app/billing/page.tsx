import type { Metadata } from 'next'
import { ActiveAccess } from '@/components/billing/ActiveAccess'
import { BillingHeader } from '@/components/billing/BillingHeader'
import { FeatureList } from '@/components/billing/FeatureList'
import { PlanCheckout } from '@/components/billing/PlanCheckout'
import { ReloadBanner } from '@/components/billing/ReloadBanner'
import { isEntitlementActive, isInternalEmail } from '@/lib/billing'
import { getEntitlement } from '@/lib/entitlements'
import { ORDER_COLUMNS, isPayable, toCheckoutOrder, type PaymentOrderRow } from '@/lib/payments/orders'
import { isPaymentConfigured } from '@/lib/payments/providers'
import { getSupabaseServer } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Aktivasi akses – SaquIn' }

// Per user, so never prerendered at build time.
export const dynamic = 'force-dynamic'

/** Everything the page shows, or null when it can't be loaded. */
async function loadBilling() {
  try {
    const supabase = await getSupabaseServer()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const [entitlement, profile, orders] = await Promise.all([
      getEntitlement(user.id),
      supabase.from('profiles').select('username, email').eq('id', user.id).maybeSingle(),
      supabase
        .from('payment_orders')
        .select(ORDER_COLUMNS)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
    ])
    if (orders.error) throw orders.error

    return {
      username: (profile.data?.username ?? user.user_metadata?.username ?? 'Pengguna') as string,
      profileEmail: (profile.data?.email ?? '') as string,
      entitlement,
      orders: orders.data as PaymentOrderRow[],
    }
  } catch (error) {
    console.error('[billing]', error)
    return null
  }
}

export default async function BillingPage() {
  const billing = await loadBilling()

  let content
  if (!billing) {
    // Never the paywall here: someone who already paid could pay again.
    content = <ReloadBanner message="Status paket kamu belum bisa dicek. Coba muat ulang halaman ini." />
  } else if (billing.entitlement && isEntitlementActive(billing.entitlement)) {
    content = <ActiveAccess entitlement={billing.entitlement} orders={billing.orders} />
  } else {
    const latest = billing.orders[0]
    content = (
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <PlanCheckout
          configured={isPaymentConfigured()}
          needsEmail={!billing.profileEmail || isInternalEmail(billing.profileEmail)}
          defaultEmail={latest?.customer_email ?? ''}
          initialOrder={latest && isPayable(latest) ? toCheckoutOrder(latest) : null}
        />
        <FeatureList className="lg:order-first" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] md:px-5 lg:pt-8">
      <BillingHeader username={billing?.username} />
      <div className="mt-5 lg:mt-12">{content}</div>
    </div>
  )
}
