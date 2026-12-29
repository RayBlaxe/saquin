import { PLAN } from '@/lib/billing'
import { FAQ_ITEMS } from '@/lib/faq'
import { formatRupiah } from '@/lib/formatters'
import { INSTAGRAM_URL, THREADS_URL } from '@/lib/social'

/** Public origin without a trailing slash. Read at build time. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://saquin.rapikan.id').replace(/\/+$/, '')

export const SITE_NAME = 'SaquIn'
export const SUPPORT_EMAIL = 'saquin@rapikan.id'

/** Rendered by scripts/compose-og.js. The price is drawn into it: re-run that script when PLAN.price changes. */
export const SHARE_IMAGE = {
  url: '/og/saquin-og.png',
  width: 1200,
  height: 630,
  alt: `SaquIn — Saku pintar, catatan rapi. Sekali bayar ${formatRupiah(PLAN.price)}, akses selamanya. Dashboard SaquIn tampil di layar HP.`,
}

export type JsonLdNode = { '@type': string } & Record<string, unknown>

const ORGANIZATION_ID = `${SITE_URL}/#organization`
const WEBSITE_ID = `${SITE_URL}/#website`
const LANDING_URL = `${SITE_URL}/welcome`

export const ORGANIZATION_SCHEMA: JsonLdNode = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/icons/icon-512x512.png`,
  email: SUPPORT_EMAIL,
  sameAs: [THREADS_URL, INSTAGRAM_URL],
}

export const WEBSITE_SCHEMA: JsonLdNode = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: 'id-ID',
  publisher: { '@id': ORGANIZATION_ID },
}

export function softwareApplicationSchema(description: string): JsonLdNode {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${LANDING_URL}#app`,
    name: SITE_NAME,
    description,
    url: LANDING_URL,
    image: `${SITE_URL}${SHARE_IMAGE.url}`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web, iOS, Android',
    inLanguage: 'id-ID',
    publisher: { '@id': ORGANIZATION_ID },
    featureList: [
      'Catat pemasukan dan pengeluaran',
      'Multi-dompet: bank, e-wallet, paylater, kartu kredit, dan tunai',
      'Anggaran, metode 50/30/20, dan batas belanja harian',
      'Split bill dari foto struk, kirim lewat WhatsApp atau email',
      'Scan struk jadi transaksi',
      'AI Advisor',
      'Aset dan kekayaan bersih',
      'Target tabungan dan tagihan rutin',
      'Laporan dan export PDF, Excel, CSV',
    ],
    offers: {
      '@type': 'Offer',
      price: String(PLAN.price),
      priceCurrency: 'IDR',
      availability: 'https://schema.org/InStock',
      url: `${LANDING_URL}#harga`,
    },
  }
}

export const FAQ_SCHEMA: JsonLdNode = {
  '@type': 'FAQPage',
  '@id': `${LANDING_URL}#faq`,
  inLanguage: 'id-ID',
  mainEntity: FAQ_ITEMS.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
}

export const LANDING_BREADCRUMB_SCHEMA: JsonLdNode = {
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Beranda', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: SITE_NAME, item: LANDING_URL },
  ],
}
