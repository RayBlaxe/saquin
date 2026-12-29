import type { Metadata } from 'next'
import { AdvisorSpotlight } from '@/components/landing/AdvisorSpotlight'
import { ClosingCta } from '@/components/landing/ClosingCta'
import { DevicesSection } from '@/components/landing/DevicesSection'
import { FaqSection } from '@/components/landing/FaqSection'
import { FeaturesSection } from '@/components/landing/FeaturesSection'
import { HeroSection } from '@/components/landing/HeroSection'
import { LandingFooter } from '@/components/landing/LandingFooter'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { PricingSection } from '@/components/landing/PricingSection'
import { SplitBillSpotlight } from '@/components/landing/SplitBillSpotlight'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'

const TITLE = 'SaquIn — Saku pintar, catatan rapi'
const DESCRIPTION = `Catat pengeluaran, atur anggaran, pantau semua dompet, tanya AI, dan bagi tagihan bareng teman. Sekali bayar ${formatRupiah(PLAN.price)}, akses selamanya.`

/** Rendered by scripts/compose-og.js. The price is drawn into it: re-run that script when PLAN.price changes. */
const SHARE_IMAGE = {
  url: '/og/saquin-og.png',
  width: 1200,
  height: 630,
  alt: `SaquIn — Saku pintar, catatan rapi. Sekali bayar ${formatRupiah(PLAN.price)}, akses selamanya. Dashboard SaquIn tampil di layar HP.`,
}

export const metadata: Metadata = {
  metadataBase: new URL('https://saquin.rapikan.id'),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/welcome' },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'SaquIn',
    url: '/welcome',
    title: TITLE,
    description: DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [SHARE_IMAGE] },
}

export default function WelcomePage() {
  return (
    <div id="landing">
      <LandingHeader />
      <main>
        <HeroSection />
        <FeaturesSection />
        <SplitBillSpotlight />
        <AdvisorSpotlight />
        <DevicesSection />
        <PricingSection />
        <FaqSection />
        <ClosingCta />
      </main>
      <LandingFooter />
    </div>
  )
}
