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
import { JsonLd } from '@/components/seo/JsonLd'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import {
  FAQ_SCHEMA,
  LANDING_BREADCRUMB_SCHEMA,
  SHARE_IMAGE,
  SITE_NAME,
  softwareApplicationSchema,
} from '@/lib/seo'

/** For search results: what it is and what it costs. */
const SEARCH_TITLE = `SaquIn — Aplikasi Catatan Keuangan, Sekali Bayar ${formatRupiah(PLAN.price)}`
const SEARCH_DESCRIPTION = `Aplikasi catatan keuangan tanpa langganan: catat pengeluaran, atur anggaran, split bill, scan struk, dan AI Advisor. ${formatRupiah(PLAN.price)} sekali bayar.`

/** For link previews, next to the share image. */
const SHARE_TITLE = 'SaquIn — Saku pintar, catatan rapi'
const SHARE_DESCRIPTION = `Catat pengeluaran, atur anggaran, pantau semua dompet, tanya AI, dan bagi tagihan bareng teman. Sekali bayar ${formatRupiah(PLAN.price)}, akses selamanya.`

export const metadata: Metadata = {
  title: { absolute: SEARCH_TITLE },
  description: SEARCH_DESCRIPTION,
  keywords: [
    'SaquIn',
    'aplikasi catatan keuangan',
    'aplikasi catatan keuangan sekali bayar',
    'aplikasi keuangan tanpa langganan',
    'aplikasi catat pengeluaran',
    'aplikasi split bill Indonesia',
    'scan struk belanja',
    'AI advisor keuangan',
    'budgeting 50/30/20',
  ],
  alternates: { canonical: '/welcome' },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: SITE_NAME,
    url: '/welcome',
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
}

export default function WelcomePage() {
  return (
    <div id="landing">
      <JsonLd nodes={[softwareApplicationSchema(SEARCH_DESCRIPTION), FAQ_SCHEMA, LANDING_BREADCRUMB_SCHEMA]} />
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
