export type FlowType = 'EXPENSE' | 'INCOME' | 'TRANSFER_INTERNAL'

/** Preset keys from lib/bankThemes; users can also name their own wallets. */
export type AccountName =
  | 'BCA' | 'MANDIRI' | 'BNI' | 'BRI' | 'SEABANK' | 'JAGO' | 'CIMB_NIAGA' | 'BSI'
  | 'BTN' | 'PERMATA' | 'DANAMON' | 'MAYBANK' | 'OCBC' | 'PANIN' | 'BANK_MEGA'
  | 'BJB' | 'JATENG' | 'JATIM' | 'KALTIMTARA' | 'SULSELBAR' | 'SUMUT' | 'SUMSELBABEL'
  | 'NAGARI' | 'ACEH' | 'DKI' | 'BANTEN' | 'NTB' | 'NTT' | 'PAPUA' | 'MALUKU' | 'KALBAR'
  | 'KALSEL' | 'RIAU_KEPRI' | 'MUAMALAT' | 'BTPN' | 'JENIUS' | 'SINARMAS' | 'KB_BUKOPIN'
  | 'MESTIKA' | 'ALLO' | 'BLU' | 'UOB' | 'SUPERBANK' | 'BANK_SAQU' | 'RAYA' | 'NEO'
  | 'AMAR' | 'VICTORIA' | 'MNC' | 'OKE' | 'QNB' | 'CITIBANK' | 'HSBC' | 'STANDARD_CHARTERED'
  | 'GOPAY' | 'SHOPEEPAY' | 'DANA' | 'OVO' | 'CIMB_OCTO_PAY' | 'LINKAJA' | 'ISAKU' | 'SAKUKU'
  | 'SPAYLATER' | 'GOPAY_LATER' | 'KREDIVO' | 'AKULAKU' | 'ATOME'
  | 'CASH' | 'MEGA_SYARIAH' | 'HONEST_CARD' | 'STOCKBIT' | 'VOUCHER_MAP'
  | 'KARTU_KREDIT' | 'E-WALLET' | 'OTHER'
  | (string & {})

export type GoalCategory = 'EMERGENCY' | 'ASSET' | 'DREAM' | 'EDUCATION' | 'TRAVEL' | 'OTHER'
export type AssetType = 'LIKUID' | 'TETAP' | 'INVESTASI' | 'SAHAM'
export type AssetStatus = 'AKTIF' | 'TERJUAL' | 'DILIKUIDASI'

export interface Profile {
  id: string
  username: string
  email?: string | null
  created_at: string
}

export interface Account {
  id: string
  user_id?: string
  account_name: AccountName
  current_balance: number
  updated_at: string
}

export interface Budget {
  id: string
  user_id?: string
  month_year: string
  category: string
  limit_amount: number
}

export interface Transaction {
  id: string
  user_id?: string
  transaction_date: string
  source_account: AccountName
  destination_account: AccountName | null
  flow_type: FlowType
  category: string
  subcategory: string | null
  amount: number
  merchant_name: string | null
  description: string
  created_at?: string
  raw_prompt?: string
}

export interface BudgetWithSpending extends Budget {
  spent: number
  remaining: number
  pct: number
}

export interface DashboardMetrics {
  netWorth: number
  liquidAssets: number
  ccDebt: number
  assetValue?: number
  totalExpenseThisMonth: number
  totalIncomeThisMonth: number
  totalBudgetThisMonth: number
  budgetRemaining: number
  daysRemainingInMonth: number
  /** Negative when a budget exists and spending + unpaid bills exceed it. */
  safeToSpendDaily: number | null
  /** How far spending + unpaid bills exceed the monthly budget (0 when within it). */
  overBudgetAmount: number
  /** Spending + unpaid bills use up the monthly budget exactly: nothing left, not over. */
  budgetExhausted: boolean
  unpaidBillsThisMonth: number
}

export interface CategorySpending {
  category: string
  amount: number
}

// ── New types ─────────────────────────────────────────────

export interface PersonalLiability {
  id: string
  user_id?: string
  creditor_name: string
  title: string
  principal_amount: number
  remaining_amount: number
  due_date_label?: string
  status: 'ACTIVE' | 'PAID'
  created_at: string
  updated_at?: string
  settled_at?: string | null
  source_account?: string
  notes?: string
}

export interface Goal {
  id: string
  user_id?: string
  title: string
  target_amount: number
  current_amount: number
  deadline: string | null
  category: GoalCategory
  icon: string
  is_achieved: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Asset {
  id: string
  user_id?: string
  asset_name: string
  asset_type: AssetType
  value: number
  account_id: string | null
  notes: string | null
  status?: AssetStatus
  created_at: string
  updated_at: string
}

// Record<dateString, totalExpense>
export type DailyExpenseMap = Record<string, number>

export interface ChatMessage {
  id: string
  dbId?: string
  role: 'user' | 'assistant'
  type: 'TEXT' | 'TRANSACTION'
  content: string
  draft?: TransactionDraft
  drafts?: TransactionDraft[]
  drafts_saved?: boolean[]
  timestamp: Date
  saved?: boolean
  saving?: boolean
}

export interface TransactionDraft {
  description: string
  amount: number
  category: string
  subcategory?: string | null
  source_account: string
  destination_account?: string | null
  flow_type: FlowType
  transaction_date: string
  merchant_name: string | null
  user_id?: string
  raw_prompt?: string
}

export interface ScanResult {
  merchant_name: string | null
  amount: number
  category: string
  transaction_date: string
  description: string
  source_account: string
  confidence: 'HIGH' | 'MEDIUM' | 'LOW'
}

// ── Langganan & Tagihan (Recurring Bills) ────────────────

export type BillType =
  | 'UTILITY'
  | 'TELECOM'
  | 'SUBSCRIPTION'
  | 'CREDIT_CARD'
  | 'PAY_LATER'
  | 'INSURANCE'
  | 'LOAN'
  | 'OTHER'

export type BillCycle =
  | 'WEEKLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'SEMIANNUAL'
  | 'YEARLY'
  | 'ONE_TIME'

export type BillStatus = 'ACTIVE' | 'PAUSED' | 'DONE'

export interface RecurringBill {
  id: string
  user_id?: string
  name: string
  provider: string
  bill_type: BillType
  amount: number
  cycle: BillCycle
  due_date: string
  reminder_days_before: number
  autopay: boolean
  source_account: string | null
  status: BillStatus
  notes: string | null
  last_paid_at: string | null
  last_paid_amount: number | null
  created_at: string
  updated_at: string
}

export interface BillPayment {
  id: string
  user_id?: string
  bill_id: string
  period: string
  amount: number
  paid_at: string
  transaction_id: string | null
  notes: string | null
  created_at: string
}

export interface BillWithMeta extends RecurringBill {
  daysUntilDue: number
  isOverdue: boolean
  isDueSoon: boolean
  monthlyEquivalent: number
}

// ── Split Bill ───────────────────────────────────────────

export type SplitBillStatus = 'draft' | 'active' | 'settled'
export type ContactType = 'whatsapp' | 'email'

export interface SplitBill {
  id: string
  user_id?: string
  title: string
  merchant_name: string | null
  receipt_date: string | null
  subtotal: number
  tax_amount: number
  service_amount: number
  discount_amount: number
  other_fee: number
  total: number
  payer_participant_id: string | null
  notes: string | null
  status: SplitBillStatus
  recorded_transaction_id: string | null
  created_at: string
  updated_at: string
}

export interface SplitBillParticipant {
  id: string
  split_bill_id: string
  name: string
  contact: string | null
  contact_type: ContactType | null
  is_owner: boolean
  paid: boolean
  paid_at: string | null
  sort_order: number
}

export interface SplitBillItem {
  id: string
  split_bill_id: string
  name: string
  quantity: number
  unit_price: number
  total_price: number
  sort_order: number
}

export interface SplitBillShare {
  item_id: string
  participant_id: string
}

export interface SplitBillDetail {
  bill: SplitBill
  participants: SplitBillParticipant[]
  items: SplitBillItem[]
  shares: SplitBillShare[]
}

/** A row in the split bill list. */
export interface SplitBillSummary extends SplitBill {
  participants: Pick<SplitBillParticipant, 'id' | 'split_bill_id' | 'name' | 'is_owner' | 'paid'>[]
}

/** What POST /api/split-bill/scan reads from a receipt photo. */
export interface SplitBillScanResult {
  merchant_name: string | null
  receipt_date: string | null
  items: { name: string; quantity: number; unit_price: number; total_price: number }[]
  subtotal: number
  tax: number
  service: number
  discount: number
  other: number
  total: number
}
