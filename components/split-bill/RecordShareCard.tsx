'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { FIELD_CLASS, FormDialog, FormError, FormField } from '@/components/shared/FormDialog'
import { Button } from '@/components/ui/button'
import { showToast } from '@/components/ui/toast'
import { useAccounts } from '@/hooks/useAccounts'
import { useCategories } from '@/hooks/useCategories'
import { splitBillRequest, SplitBillRequestError } from '@/hooks/useSplitBills'
import { isDebtAccountName } from '@/lib/bankThemes'
import { defaultCategoryForFlow, isCategoryAllowedForFlow } from '@/lib/categoryBuckets'
import { ACCOUNT_LABELS } from '@/lib/constants'
import { friendlyTransactionError } from '@/lib/errorMessages'
import { formatRupiah } from '@/lib/formatters'
import { triggerRefresh } from '@/lib/realtimeEvents'

interface Props {
  billId: string
  /** The owner's share. */
  amount: number
  recorded: boolean
  ownerIsPayer: boolean
  onRecorded: () => void
}

/** "Catat ke SaquIn": book the owner's own share as an expense, once. */
export function RecordShareCard({ billId, amount, recorded, ownerIsPayer, onRecorded }: Props) {
  const { accounts, loading: accountsLoading } = useAccounts()
  const { categories } = useCategories()
  const [open, setOpen] = useState(false)
  const [account, setAccount] = useState('')
  const [category, setCategory] = useState(defaultCategoryForFlow('EXPENSE'))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const categoryOptions = useMemo(
    () => categories.filter((c) => !c.parent_category && isCategoryAllowedForFlow(c.name, 'EXPENSE')),
    [categories]
  )
  const defaultAccount = accounts.find((a) => !isDebtAccountName(a.account_name)) ?? accounts[0]
  const selectedAccount = account || defaultAccount?.account_name || ''

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await splitBillRequest(`/api/split-bill/${billId}/record`, 'POST', {
        source_account: selectedAccount,
        category,
      })
      showToast(`Porsi kamu ${formatRupiah(amount)} tercatat`)
      setOpen(false)
      onRecorded()
      triggerRefresh()
    } catch (err) {
      if (err instanceof SplitBillRequestError && err.status === 409) {
        // Recorded from another tab or device: catch up with it.
        showToast(err.message, 'info')
        setOpen(false)
        onRecorded()
      } else {
        setError(friendlyTransactionError(err, 'Porsi kamu gagal dicatat. Coba lagi.'))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4 md:p-5">
      <h2 className="text-base font-semibold text-foreground">Catat ke SaquIn</h2>
      {recorded ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-medium text-income">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Sudah tercatat di transaksi
          </p>
          <Button asChild variant="outline" className="h-11 rounded-lg shadow-none md:h-9">
            <Link href="/transactions">Lihat transaksi</Link>
          </Button>
        </div>
      ) : amount <= 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">Porsi kamu Rp 0, jadi tidak ada yang perlu dicatat.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            {ownerIsPayer
              ? 'Hanya porsi kamu yang masuk pengeluaran. Uang yang kamu talangi untuk teman tidak ikut dihitung.'
              : 'Masukkan porsi kamu ke pengeluaran, supaya anggaranmu tetap akurat.'}
          </p>
          <Button type="button" onClick={() => setOpen(true)} className="mt-4 h-11 w-full rounded-lg shadow-none">
            Catat porsi kamu ({formatRupiah(amount)})
          </Button>
        </>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        busy={saving}
        title="Catat porsi kamu"
        description={
          <>
            <span className="font-semibold tabular-nums text-foreground">{formatRupiah(amount)}</span> masuk sebagai
            pengeluaran
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Dompet"
            hint={
              !accountsLoading && accounts.length === 0 ? (
                <>
                  Belum ada dompet.{' '}
                  <Link href="/wallets" className="font-semibold text-foreground underline underline-offset-2">
                    Tambah dompet dulu
                  </Link>
                </>
              ) : undefined
            }
          >
            <select
              value={selectedAccount}
              disabled={accounts.length === 0}
              onChange={(e) => setAccount(e.target.value)}
              className={FIELD_CLASS}
            >
              {accounts.length === 0 && <option value="">Belum ada dompet</option>}
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.account_name}>
                  {ACCOUNT_LABELS[acc.account_name] ?? acc.account_name} ({formatRupiah(acc.current_balance)})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Kategori">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={FIELD_CLASS}>
              {categoryOptions.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormError message={error} />
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={saving}
              className="h-11 rounded-lg"
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving || !selectedAccount} className="h-11 rounded-lg shadow-none">
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {saving ? 'Mencatat...' : 'Catat'}
            </Button>
          </div>
        </form>
      </FormDialog>
    </section>
  )
}
