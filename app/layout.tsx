import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import './globals.css'
import { AppShell } from '@/components/layout/AppShell'
import { JsonLd } from '@/components/seo/JsonLd'
import { MotionProvider } from '@/components/shared/MotionProvider'
import { ServiceWorkerRegister } from '@/components/shared/ServiceWorkerRegister'
import { Toaster } from '@/components/ui/toast'
import { PLAN } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { ORGANIZATION_SCHEMA, SHARE_IMAGE, SITE_NAME, SITE_URL, WEBSITE_SCHEMA } from '@/lib/seo'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim()
const bingVerification = process.env.BING_SITE_VERIFICATION?.trim()

// Canonical URLs are set per page: one here would be inherited by every route.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'SaquIn — Saku pintar, catatan rapi', template: '%s · SaquIn' },
  description: `SaquIn, aplikasi catatan keuangan pribadi dengan anggaran, split bill, scan struk, dan AI Advisor. ${formatRupiah(PLAN.price)} sekali bayar, tanpa langganan.`,
  applicationName: SITE_NAME,
  keywords: [
    'SaquIn',
    'aplikasi catatan keuangan',
    'aplikasi keuangan pribadi',
    'aplikasi keuangan tanpa langganan',
    'split bill',
    'AI advisor keuangan',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  openGraph: { type: 'website', locale: 'id_ID', siteName: SITE_NAME, images: [SHARE_IMAGE] },
  twitter: { card: 'summary_large_image', images: [SHARE_IMAGE] },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  // Setting `icons` turns off the automatic app/icon.png link, so list both.
  icons: {
    icon: { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    apple: '/icons/apple-touch-icon.png',
  },
  verification: {
    ...(googleVerification && { google: googleVerification }),
    ...(bingVerification && { other: { 'msvalidate.01': bingVerification } }),
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SaquIn',
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#090D16' },
    { media: '(prefers-color-scheme: light)', color: '#F8FAFC' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.variable} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>
        <JsonLd nodes={[ORGANIZATION_SCHEMA, WEBSITE_SCHEMA]} />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          themes={['dark', 'light']}
          disableTransitionOnChange={false}
        >
          <MotionProvider>
            <ServiceWorkerRegister />
            <AppShell>{children}</AppShell>
            <Toaster />
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
