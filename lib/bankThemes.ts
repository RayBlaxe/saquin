/**
 * lib/bankThemes.ts
 * Visual theme styling & brand helpers for Indonesian Banks, E-Wallets, Cash, and Credit Cards
 */

import type { Account, BillType, RecurringBill } from '@/types'

export interface BankTheme {
  name: string
  label: string
  shortLabel?: string
  type: 'BANK' | 'E_WALLET' | 'CASH' | 'CREDIT_CARD' | 'PAYLATER' | 'INVESTMENT' | 'VOUCHER' | 'OTHER'
  primaryColor: string
  /** File in public/logos/. */
  logo?: string
  /** Upper-case names that resolve to this preset; the longest match wins. */
  aliases?: string[]
  // Subtle atmospheric card background styling (used by modals & shared surfaces)
  bgClass: string
  borderClass: string
  badgeBg: string
  badgeText: string
  accentGlow: string
}

// Class names are spelled out so Tailwind can find them.
const TONES = {
  blue: {
    borderClass: 'border-border hover:border-blue-300/80 dark:hover:border-blue-800/70',
    badgeBg: 'bg-blue-500/10 dark:bg-blue-400/10',
    badgeText: 'text-blue-700 dark:text-blue-300',
  },
  sky: {
    borderClass: 'border-border hover:border-sky-300/80 dark:hover:border-sky-800/70',
    badgeBg: 'bg-sky-500/10 dark:bg-sky-400/10',
    badgeText: 'text-sky-700 dark:text-sky-300',
  },
  cyan: {
    borderClass: 'border-border hover:border-cyan-300/80 dark:hover:border-cyan-800/70',
    badgeBg: 'bg-cyan-500/10 dark:bg-cyan-400/10',
    badgeText: 'text-cyan-700 dark:text-cyan-300',
  },
  teal: {
    borderClass: 'border-border hover:border-teal-300/80 dark:hover:border-teal-800/70',
    badgeBg: 'bg-teal-500/10 dark:bg-teal-400/10',
    badgeText: 'text-teal-700 dark:text-teal-300',
  },
  emerald: {
    borderClass: 'border-border hover:border-emerald-300/80 dark:hover:border-emerald-800/70',
    badgeBg: 'bg-emerald-500/10 dark:bg-emerald-400/10',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    borderClass: 'border-border hover:border-amber-300/80 dark:hover:border-amber-800/70',
    badgeBg: 'bg-amber-500/10 dark:bg-amber-400/10',
    badgeText: 'text-amber-800 dark:text-amber-300',
  },
  orange: {
    borderClass: 'border-border hover:border-orange-300/80 dark:hover:border-orange-800/70',
    badgeBg: 'bg-orange-500/10 dark:bg-orange-400/10',
    badgeText: 'text-orange-700 dark:text-orange-300',
  },
  red: {
    borderClass: 'border-border hover:border-red-300/80 dark:hover:border-red-800/70',
    badgeBg: 'bg-red-500/10 dark:bg-red-400/10',
    badgeText: 'text-red-700 dark:text-red-300',
  },
  rose: {
    borderClass: 'border-border hover:border-rose-300/80 dark:hover:border-rose-800/70',
    badgeBg: 'bg-rose-500/10 dark:bg-rose-400/10',
    badgeText: 'text-rose-700 dark:text-rose-300',
  },
  purple: {
    borderClass: 'border-border hover:border-purple-300/80 dark:hover:border-purple-800/70',
    badgeBg: 'bg-purple-500/10 dark:bg-purple-400/10',
    badgeText: 'text-purple-700 dark:text-purple-300',
  },
  indigo: {
    borderClass: 'border-border hover:border-indigo-300/80 dark:hover:border-indigo-700/60',
    badgeBg: 'bg-indigo-500/10 dark:bg-indigo-400/15',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
  },
  slate: {
    borderClass: 'border-border hover:border-muted-foreground/40',
    badgeBg: 'bg-slate-500/10 dark:bg-slate-400/10',
    badgeText: 'text-slate-700 dark:text-slate-300',
  },
}

type Tone = keyof typeof TONES

function makeTheme(
  name: string,
  label: string,
  shortLabel: string,
  type: BankTheme['type'],
  primaryColor: string,
  tone: Tone
): BankTheme {
  const isCard = type === 'CREDIT_CARD'
  return {
    name,
    label,
    shortLabel,
    type,
    primaryColor,
    bgClass: isCard ? 'bg-slate-50 dark:bg-[#111827]' : 'bg-white dark:bg-[#111827]',
    ...TONES[tone],
    accentGlow: hexToRgba(primaryColor, isCard ? 0.16 : 0.12),
  }
}

/** `logo` defaults to the slug of the key ("BANK_MEGA" → bank-mega.svg); null means none. */
function preset(
  name: string,
  label: string,
  shortLabel: string,
  type: BankTheme['type'],
  primaryColor: string,
  tone: Tone,
  aliases: string[],
  logo: string | null = `${name.toLowerCase().replace(/_/g, '-')}.svg`
): BankTheme {
  return { ...makeTheme(name, label, shortLabel, type, primaryColor, tone), aliases, logo: logo ?? undefined }
}

// Order matters: it is the order in pickers and breaks ties between equally long aliases.
const PRESET_LIST: BankTheme[] = [
  // Banks
  preset('BCA', 'Bank Central Asia (BCA)', 'BCA', 'BANK', '#005BAA', 'blue', ['BCA', 'BANK CENTRAL ASIA', 'MYBCA', 'M BCA', 'KLIKBCA', 'BCA MOBILE']),
  preset('MANDIRI', 'Bank Mandiri', 'Mandiri', 'BANK', '#003D79', 'sky', ['MANDIRI', 'LIVIN']),
  preset('BNI', 'Bank Negara Indonesia (BNI)', 'BNI', 'BANK', '#006885', 'teal', ['BNI', 'BANK NEGARA INDONESIA', 'WONDR']),
  preset('BRI', 'Bank Rakyat Indonesia (BRI)', 'BRI', 'BANK', '#00529C', 'blue', ['BRI', 'BANK RAKYAT INDONESIA', 'BRIMO']),
  preset('SEABANK', 'SeaBank Indonesia', 'SeaBank', 'BANK', '#FF5B00', 'orange', ['SEABANK', 'SEA BANK', 'SEA']),
  preset('JAGO', 'Bank Jago', 'Bank Jago', 'BANK', '#F59E0B', 'amber', ['JAGO']),
  preset('CIMB_NIAGA', 'CIMB Niaga', 'CIMB Niaga', 'BANK', '#C8102E', 'red', ['CIMB', 'CIMB NIAGA', 'NIAGA'], 'cimb.svg'),
  preset('BSI', 'Bank Syariah Indonesia (BSI)', 'BSI', 'BANK', '#00A39D', 'teal', ['BSI', 'SYARIAH INDONESIA', 'BYOND']),
  preset('BTN', 'Bank Tabungan Negara (BTN)', 'BTN', 'BANK', '#0A4A8F', 'blue', ['BTN', 'BANK TABUNGAN NEGARA']),
  preset('PERMATA', 'Bank Permata', 'Permata', 'BANK', '#00A650', 'emerald', ['PERMATA']),
  preset('DANAMON', 'Bank Danamon', 'Danamon', 'BANK', '#F58220', 'orange', ['DANAMON', 'D BANK']),
  preset('MAYBANK', 'Maybank Indonesia', 'Maybank', 'BANK', '#D99A00', 'amber', ['MAYBANK', 'M2U']),
  preset('OCBC', 'OCBC Indonesia', 'OCBC', 'BANK', '#E1251B', 'red', ['OCBC', 'NISP']),
  preset('PANIN', 'Bank Panin', 'Panin', 'BANK', '#00539F', 'blue', ['PANIN']),
  preset('BANK_MEGA', 'Bank Mega', 'Bank Mega', 'BANK', '#E8850C', 'orange', ['BANK MEGA']),
  preset('BJB', 'Bank BJB (Jabar Banten)', 'BJB', 'BANK', '#005BAC', 'blue', ['BJB', 'BANK JABAR', 'JAWA BARAT']),
  preset('JATENG', 'Bank Jateng', 'Bank Jateng', 'BANK', '#C8102E', 'red', ['JATENG', 'BANK JAWA TENGAH']),
  preset('JATIM', 'Bank Jatim', 'Bank Jatim', 'BANK', '#D71920', 'red', ['JATIM', 'BANK JAWA TIMUR']),
  preset('KALTIMTARA', 'Bankaltimtara', 'Kaltimtara', 'BANK', '#00843D', 'emerald', ['KALTIMTARA', 'BANKALTIMTARA', 'KALIMANTAN TIMUR']),
  preset('SULSELBAR', 'Bank Sulselbar', 'Sulselbar', 'BANK', '#00529C', 'blue', ['SULSELBAR', 'SULAWESI SELATAN']),
  preset('SUMUT', 'Bank Sumut', 'Bank Sumut', 'BANK', '#F26522', 'orange', ['SUMUT', 'SUMATERA UTARA']),
  preset('SUMSELBABEL', 'Bank Sumsel Babel', 'Sumsel Babel', 'BANK', '#0054A6', 'blue', ['SUMSELBABEL', 'SUMSEL BABEL', 'SUMATERA SELATAN']),
  preset('NAGARI', 'Bank Nagari', 'Bank Nagari', 'BANK', '#0B5FA5', 'blue', ['NAGARI']),
  preset('ACEH', 'Bank Aceh Syariah', 'Bank Aceh', 'BANK', '#00764A', 'emerald', ['BANK ACEH', 'BANK ACEH SYARIAH']),
  preset('DKI', 'Bank DKI (Bank Jakarta)', 'Bank DKI', 'BANK', '#E4002B', 'red', ['DKI', 'BANK DKI', 'BANK JAKARTA']),
  preset('BANTEN', 'Bank Banten', 'Bank Banten', 'BANK', '#1D4E9E', 'blue', ['BANK BANTEN']),
  preset('NTB', 'Bank NTB Syariah', 'NTB Syariah', 'BANK', '#007A4D', 'emerald', ['NTB', 'BANK NTB SYARIAH', 'NUSA TENGGARA BARAT']),
  preset('NTT', 'Bank NTT', 'Bank NTT', 'BANK', '#0066B3', 'blue', ['NTT', 'BANK NTT', 'NUSA TENGGARA TIMUR']),
  preset('PAPUA', 'Bank Papua', 'Bank Papua', 'BANK', '#D32F2F', 'red', ['BANK PAPUA']),
  preset('MALUKU', 'Bank Maluku Malut', 'Bank Maluku', 'BANK', '#1565C0', 'blue', ['BANK MALUKU']),
  preset('KALBAR', 'Bank Kalbar', 'Bank Kalbar', 'BANK', '#C62828', 'red', ['KALBAR', 'KALIMANTAN BARAT']),
  preset('KALSEL', 'Bank Kalsel', 'Bank Kalsel', 'BANK', '#D99100', 'amber', ['KALSEL', 'KALIMANTAN SELATAN']),
  preset('RIAU_KEPRI', 'Bank Riau Kepri Syariah', 'Riau Kepri', 'BANK', '#00833E', 'emerald', ['RIAU KEPRI', 'BANK RIAU', 'BRK SYARIAH']),
  preset('MUAMALAT', 'Bank Muamalat', 'Muamalat', 'BANK', '#4B286D', 'purple', ['MUAMALAT']),
  preset('BTPN', 'Bank BTPN (SMBC Indonesia)', 'BTPN', 'BANK', '#F36F21', 'orange', ['BTPN', 'SMBC']),
  preset('JENIUS', 'Jenius (BTPN)', 'Jenius', 'BANK', '#009FCB', 'cyan', ['JENIUS']),
  preset('SINARMAS', 'Bank Sinarmas', 'Sinarmas', 'BANK', '#E31E24', 'red', ['SINARMAS', 'SIMOBI']),
  preset('KB_BUKOPIN', 'KB Bank (Bukopin)', 'KB Bank', 'BANK', '#D9A000', 'amber', ['KB BANK', 'KB BUKOPIN', 'BUKOPIN']),
  preset('MESTIKA', 'Bank Mestika', 'Mestika', 'BANK', '#0B6E4F', 'emerald', ['MESTIKA']),
  preset('ALLO', 'Allo Bank', 'Allo Bank', 'BANK', '#F7941E', 'orange', ['ALLO BANK', 'ALLOBANK']),
  preset('BLU', 'blu by BCA Digital', 'blu', 'BANK', '#00A7D6', 'cyan', ['BLU', 'BLU BCA', 'BCA DIGITAL', 'BLU BY BCA', 'BLU BY BCA DIGITAL']),
  preset('UOB', 'UOB Indonesia', 'UOB', 'BANK', '#0B2A63', 'blue', ['UOB', 'TMRW', 'UNITED OVERSEAS BANK']),
  preset('SUPERBANK', 'Superbank', 'Superbank', 'BANK', '#4E9F2F', 'emerald', ['SUPERBANK', 'SUPER BANK']),
  preset('BANK_SAQU', 'Bank Saqu', 'Bank Saqu', 'BANK', '#6C3FC5', 'purple', ['SAQU', 'BANK SAQU']),
  preset('RAYA', 'Bank Raya', 'Bank Raya', 'BANK', '#0072BC', 'sky', ['BANK RAYA', 'RAYA DIGITAL']),
  preset('NEO', 'Bank Neo Commerce', 'Neo Bank', 'BANK', '#D9A300', 'amber', ['BANK NEO', 'NEOBANK', 'NEO BANK', 'NEO COMMERCE', 'BANK NEO COMMERCE']),
  preset('AMAR', 'Amar Bank', 'Amar Bank', 'BANK', '#D98E00', 'amber', ['AMAR BANK', 'BANK AMAR']),
  preset('VICTORIA', 'Bank Victoria', 'Victoria', 'BANK', '#C4161C', 'red', ['VICTORIA']),
  preset('MNC', 'MNC Bank', 'MNC Bank', 'BANK', '#00539B', 'blue', ['MNC', 'MNC BANK', 'MOTIONBANK']),
  preset('OKE', 'OK Bank (Oke Indonesia)', 'OK Bank', 'BANK', '#F15A22', 'orange', ['OKE BANK', 'BANK OKE', 'OK BANK']),
  preset('QNB', 'QNB Indonesia', 'QNB', 'BANK', '#6D1F63', 'purple', ['QNB']),
  preset('CITIBANK', 'Citibank', 'Citibank', 'BANK', '#056DAE', 'sky', ['CITI', 'CITIBANK']),
  preset('HSBC', 'HSBC Indonesia', 'HSBC', 'BANK', '#DB0011', 'red', ['HSBC']),
  preset('STANDARD_CHARTERED', 'Standard Chartered', 'StanChart', 'BANK', '#0473EA', 'blue', ['STANDARD CHARTERED', 'STANCHART']),

  // E-wallets
  preset('GOPAY', 'GoPay', 'GoPay', 'E_WALLET', '#00AED6', 'cyan', ['GOPAY', 'GO PAY']),
  preset('SHOPEEPAY', 'ShopeePay', 'ShopeePay', 'E_WALLET', '#EE4D2D', 'orange', ['SHOPEEPAY', 'SHOPEE PAY', 'SHOPEE'], 'shopee.svg'),
  preset('DANA', 'DANA Wallet', 'DANA', 'E_WALLET', '#118EEA', 'sky', ['DANA']),
  preset('OVO', 'OVO', 'OVO', 'E_WALLET', '#4C2A86', 'purple', ['OVO']),
  preset('CIMB_OCTO_PAY', 'CIMB OCTO Pay', 'CIMB OCTO', 'E_WALLET', '#C8102E', 'red', ['OCTO', 'CIMB OCTO', 'OCTO PAY'], 'cimb.svg'),
  preset('LINKAJA', 'LinkAja', 'LinkAja', 'E_WALLET', '#E82529', 'red', ['LINKAJA', 'LINK AJA']),
  preset('ISAKU', 'i.saku', 'i.saku', 'E_WALLET', '#E31E26', 'red', ['ISAKU', 'I SAKU']),
  preset('SAKUKU', 'Sakuku (BCA)', 'Sakuku', 'E_WALLET', '#0066AE', 'blue', ['SAKUKU']),

  // PayLater
  preset('SPAYLATER', 'SPayLater (Shopee)', 'SPayLater', 'PAYLATER', '#F53D2D', 'orange', ['SPAYLATER', 'SPAY LATER', 'SHOPEE PAYLATER', 'SHOPEE PAY LATER', 'SHOPEEPAY LATER'], 'spaylater.png'),
  preset('GOPAY_LATER', 'GoPay Later', 'GoPay Later', 'PAYLATER', '#0090B2', 'cyan', ['GOPAY LATER', 'GOPAYLATER', 'GOPAY PAYLATER', 'GO PAY LATER']),
  preset('KREDIVO', 'Kredivo', 'Kredivo', 'PAYLATER', '#E8850C', 'orange', ['KREDIVO']),
  preset('AKULAKU', 'Akulaku PayLater', 'Akulaku', 'PAYLATER', '#E5262C', 'red', ['AKULAKU']),
  preset('ATOME', 'Atome PayLater', 'Atome', 'PAYLATER', '#A89A00', 'amber', ['ATOME']),

  // Everything else
  preset('CASH', 'Uang Tunai (Cash)', 'Tunai', 'CASH', '#10B981', 'emerald', [], null),
  preset('MEGA_SYARIAH', 'Kartu Kredit (Mega)', 'Mega Syariah', 'CREDIT_CARD', '#8B5CF6', 'purple', ['MEGA SYARIAH'], 'mega-syariah.png'),
  preset('HONEST_CARD', 'Kartu Kredit (Honest)', 'Honest Card', 'CREDIT_CARD', '#E11D48', 'rose', ['HONEST'], 'honest.png'),
  preset('STOCKBIT', 'RDN Investasi (Stockbit)', 'Stockbit RDN', 'INVESTMENT', '#10B981', 'emerald', ['STOCKBIT'], 'stockbit.png'),
  preset('VOUCHER_MAP', 'Voucher MAP', 'Voucher MAP', 'VOUCHER', '#E11D48', 'rose', ['VOUCHER', 'VOUCHER MAP'], 'voucher-map.png'),
]

export const BANK_PRESETS: Record<string, BankTheme> = Object.fromEntries(
  PRESET_LIST.map((theme) => [theme.name, theme])
)

/** Upper-case, with every run of punctuation or spaces collapsed to one space. */
export function normalizeAccountName(value: string): string {
  return (value || '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
}

const ALIASES = PRESET_LIST.flatMap((theme) => (theme.aliases ?? []).map((alias) => ({ alias, theme })))

// Words too common to identify a brand from a partial name.
const GENERIC_NAME_WORDS = new Set([
  'BANK', 'SYARIAH', 'DIGITAL', 'INDONESIA', 'MOBILE', 'TABUNGAN', 'SIMPANAN', 'DAERAH',
  'PAY', 'LATER', 'PAYLATER', 'WALLET', 'DANA', 'CASH', 'KARTU', 'KREDIT', 'CARD',
  'UTARA', 'SELATAN', 'TIMUR', 'BARAT', 'TENGAH',
])

function containsWords(text: string, words: string): boolean {
  return ` ${text} `.includes(` ${words} `)
}

function matchAlias(input: string): BankTheme | null {
  let best: { theme: BankTheme; weight: number } | null = null
  for (const { alias, theme } of ALIASES) {
    // Short aliases match whole words only: "JAGO" must not match "JAGOAN".
    const found = alias.length > 5 ? input.includes(alias) : containsWords(input, alias)
    // "Dana" also means funds ("DANA DARURAT BCA"), so any other brand beats it.
    const weight = alias === 'DANA' ? 0 : alias.length
    if (found && (!best || weight > best.weight)) best = { theme, weight }
  }
  if (best) return best.theme

  // A partial name ("STANDARD") counts only when exactly one preset fits.
  if (input.length < 4 || input.split(' ').every((word) => GENERIC_NAME_WORDS.has(word))) return null
  const partial = new Set(ALIASES.filter(({ alias }) => containsWords(alias, input)).map(({ theme }) => theme))
  return partial.size === 1 ? [...partial][0] : null
}

export function getBankTheme(accountName: string): BankTheme {
  const norm = (accountName || '').toUpperCase().trim()
  const words = normalizeAccountName(norm)

  const exact = BANK_PRESETS[norm] ?? BANK_PRESETS[words.replace(/ /g, '_')]
  if (exact) return exact

  if (norm === 'OTHER') return makeTheme('OTHER', 'Lainnya', 'Lainnya', 'OTHER', '#94A3B8', 'slate')

  // OCTO wins over CIMB whatever the alias lengths.
  if (/\bOCTO(?!BER)/.test(words)) return BANK_PRESETS.CIMB_OCTO_PAY

  const byAlias = matchAlias(words)
  if (byAlias) return byAlias

  if (norm.includes('MEGA')) return BANK_PRESETS.MEGA_SYARIAH

  const custom = (type: BankTheme['type'], color: string, tone: Tone) =>
    makeTheme(accountName, accountName, accountName, type, color, tone)

  // Investment accounts
  if (norm.includes('RDN') || norm.includes('INVESTASI') || norm.includes('BIBIT')) {
    return custom('INVESTMENT', '#10B981', 'emerald')
  }

  if (/PAY ?LATER/.test(words)) return custom('PAYLATER', '#EA580C', 'orange')

  // Credit cards based on keywords
  if (/(CARD|KREDIT|CREDIT|KARTU|CICILAN|VISA|MASTER)/.test(norm)) {
    return custom('CREDIT_CARD', norm.includes('VISA') ? '#2563EB' : '#6366F1', 'indigo')
  }

  if (/(WALLET|PAY|OVO|DANA|GOPAY|LINKAJA)/.test(norm)) return custom('E_WALLET', '#0EA5E9', 'sky')

  if (norm.includes('CASH') || norm.includes('TUNAI') || norm.includes('DOMPET')) {
    return BANK_PRESETS.CASH
  }

  return custom('BANK', '#64748B', 'slate')
}

// ── Shared Visual Language Tokens ───────────────────────────────────────────

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim()
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean
  if (full.length !== 6) return `rgba(100, 116, 139, ${alpha})`
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) return `rgba(100, 116, 139, ${alpha})`
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function isDebtAccountType(type: BankTheme['type']): boolean {
  return type === 'CREDIT_CARD' || type === 'PAYLATER'
}

/**
 * Single source of truth for "is this account a debt/credit account?".
 * Explicit debt keywords win over bank-brand keywords (e.g. "Kartu Kredit BCA"
 * must NOT be classified as a plain BCA bank account), otherwise fall back to
 * the theme type resolved by getBankTheme().
 */
export function isDebtAccountName(accountName: string): boolean {
  const norm = (accountName || '').toUpperCase().trim()
  if (!norm) return false
  if (/(CARD|KREDIT|CREDIT|PAY[ _-]?LATER|CICILAN|VISA|MASTER)/.test(norm)) return true
  return isDebtAccountType(getBankTheme(accountName).type)
}

export function isCardBillType(billType: BillType): boolean {
  return billType === 'CREDIT_CARD' || billType === 'PAY_LATER'
}

// Words that describe the instrument, not the brand — never enough for a match.
const GENERIC_CARD_WORDS = new Set([
  'KARTU', 'KREDIT', 'CREDIT', 'CARD', 'CC', 'VISA', 'MASTER', 'MASTERCARD',
  'PAYLATER', 'PAY', 'LATER', 'CICILAN', 'TAGIHAN', 'BAYAR', 'BANK', 'SYARIAH',
])

function brandWords(...texts: (string | undefined)[]): Set<string> {
  const words = texts.filter(Boolean).join(' ').toUpperCase().split(/[^A-Z0-9]+/)
  return new Set(words.filter((w) => w.length > 1 && !GENERIC_CARD_WORDS.has(w)))
}

/**
 * Which of the user's card / pay-later wallets does this bill settle?
 * Bills have no explicit card column, so match the brand in the bill's name and
 * provider ("Shopee PayLater" → SPAYLATER), then fall back to the bill's own
 * account when that is a card. Returns null when nothing matches or the match
 * is ambiguous — callers must then treat the bill as untracked.
 */
export function resolveBillCardAccount(
  bill: Pick<RecurringBill, 'bill_type' | 'name' | 'provider' | 'source_account'>,
  accounts: Pick<Account, 'account_name'>[]
): string | null {
  if (!isCardBillType(bill.bill_type)) return null

  const cards = accounts
    .map((a) => a.account_name as string)
    .filter((name) => {
      if (!isDebtAccountName(name)) return false
      const isPayLater =
        name.toUpperCase().includes('PAYLATER') || getBankTheme(name).type === 'PAYLATER'
      return isPayLater === (bill.bill_type === 'PAY_LATER')
    })

  const billWords = brandWords(bill.name, bill.provider)
  const scored = cards.map((name) => {
    const words = brandWords(name, BANK_PRESETS[name]?.label, getBankTheme(name).shortLabel)
    return { name, score: [...words].filter((w) => billWords.has(w)).length }
  })
  const best = Math.max(0, ...scored.map((c) => c.score))
  const matches = best > 0 ? scored.filter((c) => c.score === best).map((c) => c.name) : cards
  if (best > 0 && matches.length === 1) return matches[0]

  return matches.find((name) => name === bill.source_account) ?? null
}

export function getAccountTypeLabel(type: BankTheme['type']): string {
  switch (type) {
    case 'CREDIT_CARD':
      return 'Kartu Kredit'
    case 'PAYLATER':
      return 'PayLater'
    case 'E_WALLET':
      return 'E-Wallet'
    case 'CASH':
      return 'Kas Tunai'
    case 'INVESTMENT':
      return 'Investasi'
    case 'VOUCHER':
      return 'Voucher'
    case 'OTHER':
      return 'Lainnya'
    default:
      return 'Bank'
  }
}

export function getBrandWashBackground(primaryColor: string, isCC = false): string {
  const stop = hexToRgba(primaryColor, isCC ? 0.18 : 1)
  return isCC
    ? `radial-gradient(110% 90% at 95% 0%, ${stop} 0%, transparent 60%), linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 45%)`
    : `radial-gradient(115% 85% at 0% 0%, ${stop} 0%, transparent 65%)`
}

export function getBrandEdgeBackground(primaryColor: string): string {
  return `linear-gradient(90deg, ${primaryColor} 0%, ${hexToRgba(primaryColor, 0.35)} 72%, transparent 100%)`
}

export const ACCOUNT_CARD_INTERACTIVE_SURFACE =
  'relative overflow-hidden rounded-2xl border transition-[transform,box-shadow,border-color] duration-200 ease-out hover:scale-[1.01] active:scale-[0.995]'

export const ACCOUNT_CARD_STANDARD_SURFACE =
  'bg-white dark:bg-[#111827] border-border shadow-[0_1px_2px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-muted-foreground/40 hover:shadow-[0_10px_22px_-10px_rgba(15,23,42,0.12),0_2px_6px_-2px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.9)] dark:hover:shadow-[0_12px_26px_-10px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.07)]'

export const ACCOUNT_CARD_CC_SURFACE =
  'bg-gradient-to-br from-[#1C2332] via-[#131926] to-[#0B0F17] text-slate-50 border-slate-700/75 dark:border-slate-700/65 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] hover:border-slate-500/80 dark:hover:border-slate-600/80 hover:shadow-[0_14px_28px_-10px_rgba(15,23,42,0.6),inset_0_1px_0_rgba(255,255,255,0.16)]'

export const ACCOUNT_BALANCE_TEXT_CLASS =
  'font-mono tabular-nums tracking-[-0.03em] font-bold'

export const ACCOUNT_DEBT_BADGE_CLASS =
  'inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-rose-300 ring-1 ring-inset ring-rose-400/25'
