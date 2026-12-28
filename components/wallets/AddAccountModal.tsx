'use client'

import React, { useState } from 'react'
import { Loader2, Plus, Search } from 'lucide-react'
import { BankLogo } from '@/components/shared/BankLogo'
import { FIELD_CLASS, FormDialog, FormError, FormField, LABEL_CLASS } from '@/components/shared/FormDialog'
import { Button } from '@/components/ui/button'
import { walletName, walletType } from '@/components/wallets/walletDisplay'
import {
  BANK_PRESETS,
  getAccountTypeLabel,
  isDebtAccountName,
  normalizeAccountName,
  type BankTheme,
} from '@/lib/bankThemes'
import { ACCOUNT_LABELS } from '@/lib/constants'
import { friendlyTransactionError } from '@/lib/errorMessages'
import { insertAccount } from '@/lib/queries'
import { triggerRefresh } from '@/lib/realtimeEvents'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

interface Props {
  open: boolean
  onClose: () => void
  existingAccountNames: string[]
  onCreated: () => void
}

interface PresetOption {
  key: string
  label: string
  /** Everything the search box matches against. */
  search: string
}

function presetOption(key: string): PresetOption {
  const theme = BANK_PRESETS[key]
  const label = ACCOUNT_LABELS[key]
  return {
    key,
    label,
    search: normalizeAccountName([key, label, theme?.label, ...(theme?.aliases ?? [])].join(' ')),
  }
}

function presetsOfType(type: BankTheme['type']) {
  return Object.values(BANK_PRESETS)
    .filter((theme) => theme.type === type)
    .map((theme) => presetOption(theme.name))
}

const OTHER_GROUP = 'Lainnya'

const PRESET_GROUPS = [
  { title: 'Bank', options: presetsOfType('BANK') },
  { title: 'E-Wallet', options: presetsOfType('E_WALLET') },
  { title: 'PayLater', options: presetsOfType('PAYLATER') },
  { title: OTHER_GROUP, options: ['CASH', 'VOUCHER_MAP', 'KARTU_KREDIT'].map(presetOption) },
]

const DEFAULT_CARD_NAME = 'KARTU KREDIT'

function presetClass(active: boolean) {
  return cn(
    'flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg border p-2 text-center text-xs text-foreground transition-colors',
    active ? 'border-primary bg-primary/10 font-semibold' : 'border-border hover:bg-surface-2'
  )
}

export function AddAccountModal({
  open,
  onClose,
  existingAccountNames,
  onCreated,
}: Props) {
  const [selectedPreset, setSelectedPreset] = useState('BCA')
  const [customName, setCustomName] = useState('')
  const [balance, setBalance] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')

  const search = normalizeAccountName(query)
  const groups = PRESET_GROUPS.map((group) => ({
    ...group,
    options: group.options.filter((option) => option.search.includes(search)),
  }))
  const noMatch = groups.every((group) => group.options.length === 0)

  const isCustom = selectedPreset === 'CUSTOM'
  const isCard = selectedPreset === 'KARTU_KREDIT'
  const typedName = customName.trim().toUpperCase()
  // The untouched card name maps to the preset key other screens know.
  const effectiveName =
    isCustom || (isCard && typedName !== DEFAULT_CARD_NAME) ? typedName : selectedPreset
  const isDebt = isCard || isDebtAccountName(effectiveName)
  // Debt is asked for as a positive amount and stored as a negative balance.
  const enteredBalance = Number(balance) || 0
  const openingBalance = isDebt ? -Math.abs(enteredBalance) : enteredBalance

  const handleSelectPreset = (key: string) => {
    setSelectedPreset(key)
    setError('')
    if (key === 'KARTU_KREDIT') {
      setCustomName(DEFAULT_CARD_NAME)
    }
  }

  const handleSelectCustom = () => {
    setSelectedPreset('CUSTOM')
    setError('')
    // A search with no result is most likely the name they want.
    if (noMatch) setCustomName(query.trim())
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!effectiveName) {
      setError('Nama akun atau bank wajib diisi')
      return
    }

    if (existingAccountNames.map(n => n.toUpperCase()).includes(effectiveName)) {
      setError(`Akun dengan nama "${effectiveName}" sudah ada di dompet kamu`)
      return
    }

    // Wallet type comes from the name, so a card must be recognizable by it.
    if (isCard && !isDebtAccountName(effectiveName)) {
      setError('Nama kartu harus memuat kata "Kredit" atau "Card" supaya dihitung sebagai utang')
      return
    }

    setLoading(true)
    setError('')
    try {
      await insertAccount({
        account_name: effectiveName,
        current_balance: openingBalance,
      })
      triggerRefresh()
      setSelectedPreset('BCA')
      setCustomName('')
      setBalance('')
      setQuery('')
      onCreated()
      onClose()
    } catch (err) {
      setError(friendlyTransactionError(err, 'Gagal menambahkan dompet'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      busy={loading}
      title="Tambah rekening / dompet"
      description="Pilih bank, e-wallet, PayLater, atau kartu kredit"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset>
          <legend className={LABEL_CLASS}>Bank / layanan</legend>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Enter here must not add the wallet that happens to be selected.
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              aria-label="Cari bank atau e-wallet"
              placeholder="Cari bank atau e-wallet"
              className={cn(FIELD_CLASS, 'pl-9')}
            />
          </div>

          <div className="mt-2 max-h-[38dvh] space-y-3 overflow-y-auto overscroll-contain rounded-lg border border-border p-2">
            {noMatch && (
              <p role="status" className="text-sm text-muted-foreground">
                Belum ada di daftar. Pilih Nama sendiri untuk menambahkannya.
              </p>
            )}
            {groups.map(
              (group) =>
                (group.options.length > 0 || group.title === OTHER_GROUP) && (
                  <div key={group.title} role="group" aria-label={group.title}>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">{group.title}</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {group.options.map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => handleSelectPreset(p.key)}
                          aria-pressed={selectedPreset === p.key}
                          className={presetClass(selectedPreset === p.key)}
                        >
                          <span className="flex h-9 items-center">
                            <BankLogo name={p.key} size="sm" />
                          </span>
                          <span className="w-full truncate">{p.label}</span>
                        </button>
                      ))}
                      {group.title === OTHER_GROUP && (
                        <button
                          type="button"
                          onClick={handleSelectCustom}
                          aria-pressed={isCustom}
                          className={presetClass(isCustom)}
                        >
                          <span className="flex h-9 items-center">
                            <Plus className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                          </span>
                          <span className="w-full truncate">Nama sendiri</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
            )}
          </div>
        </fieldset>

        {/* Custom Name input if 'CUSTOM' or 'KARTU_KREDIT' */}
        {(isCustom || isCard) && (
          <FormField label={isCard ? 'Nama kartu' : 'Nama dompet / bank'}>
            <input
              type="text"
              value={customName}
              onChange={(e) => {
                setCustomName(e.target.value)
                if (error) setError('')
              }}
              placeholder={isCard ? 'Contoh: KARTU KREDIT BCA' : 'Contoh: KOPERASI, CELENGAN'}
              className={cn(FIELD_CLASS, 'uppercase')}
              required
            />
          </FormField>
        )}

        <FormField
          label={isDebt ? 'Saldo terutang saat ini (Rp, 0 jika lunas)' : 'Saldo awal (Rp)'}
        >
          <input
            type="number"
            step="1"
            placeholder="0"
            value={balance}
            onChange={(e) => {
              setBalance(e.target.value)
              if (error) setError('')
            }}
            className={cn(FIELD_CLASS, 'font-semibold tabular-nums')}
          />
        </FormField>

        {/* What will be added */}
        <div className="flex items-center gap-3 border-t border-border pt-4">
          <BankLogo name={effectiveName || 'BCA'} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {effectiveName ? walletName(effectiveName) : 'Dompet baru'}
            </p>
            <p className="text-xs text-muted-foreground">{getAccountTypeLabel(walletType(effectiveName))}</p>
          </div>
          <p
            className={cn(
              'shrink-0 text-sm font-semibold tabular-nums',
              openingBalance < 0 ? 'text-expense' : 'text-foreground'
            )}
          >
            {formatRupiah(openingBalance)}
          </p>
        </div>

        <FormError message={error} />

        <Button type="submit" disabled={loading} className="h-11 w-full shadow-none">
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {loading ? 'Menyimpan...' : 'Tambahkan ke dompet'}
        </Button>
      </form>
    </FormDialog>
  )
}
