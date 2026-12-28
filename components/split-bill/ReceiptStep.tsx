'use client'

import { useRef, useState } from 'react'
import { Camera, Image as ImageIcon, Loader2, PencilLine, Plus, Trash2 } from 'lucide-react'
import { FIELD_CLASS, FormField } from '@/components/shared/FormDialog'
import { ErrorBanner } from '@/components/shared/StateFeedback'
import { Button } from '@/components/ui/button'
import { showToast } from '@/components/ui/toast'
import { splitBillRequest } from '@/hooks/useSplitBills'
import { friendlyTransactionError } from '@/lib/errorMessages'
import { extractDigits, formatAmountInput, formatRupiah } from '@/lib/formatters'
import { shrinkReceiptImage } from '@/lib/receiptImage'
import { MAX_SPLIT_ITEMS } from '@/lib/splitBillInput'
import { cn } from '@/lib/utils'
import type { SplitBillScanResult } from '@/types'
import {
  applyScan,
  createItem,
  editItem,
  getDraftTotals,
  type DraftItem,
  type FeeKey,
  type SplitDraft,
} from './draft'

const FEES: { key: FeeKey; label: string }[] = [
  { key: 'tax', label: 'Pajak' },
  { key: 'service', label: 'Service' },
  { key: 'discount', label: 'Diskon' },
  { key: 'other', label: 'Biaya lain' },
]

interface Props {
  draft: SplitDraft
  today: string
  onChange: (update: (draft: SplitDraft) => SplitDraft) => void
}

function MoneyInput({
  value,
  onChange,
  className,
  ...aria
}: {
  value: string
  onChange: (digits: string) => void
  className?: string
  'aria-describedby'?: string
}) {
  return (
    <input
      {...aria}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={formatAmountInput(value)}
      onChange={(e) => onChange(extractDigits(e.target.value).slice(0, 13))}
      placeholder="0"
      className={cn(FIELD_CLASS, 'tabular-nums', className)}
    />
  )
}

export function ReceiptStep({ draft, today, onChange }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState('')

  const { subtotal, computed, total } = getDraftTotals(draft)
  const receiptGap = draft.receiptTotal === null ? 0 : Math.abs(draft.receiptTotal - total)
  const computedGap = Math.abs(total - computed)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    // Lets the same photo be picked again after an error.
    e.target.value = ''
    if (!file) return
    setScanning(true)
    setScanError('')
    try {
      const form = new FormData()
      form.append('image', await shrinkReceiptImage(file))
      const scan = await splitBillRequest<SplitBillScanResult>('/api/split-bill/scan', 'POST', form)
      onChange((prev) => applyScan(prev, scan, today))
      showToast(`${scan.items.length} item terbaca. Cek dulu, ya`)
    } catch (err) {
      setScanError(friendlyTransactionError(err, 'Gagal membaca struk. Coba lagi.'))
    } finally {
      setScanning(false)
    }
  }

  function updateItem(id: string, field: Parameters<typeof editItem>[1], value: string) {
    onChange((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? editItem(item, field, value) : item)),
    }))
  }

  const addItem = () => onChange((prev) => ({ ...prev, items: [...prev.items, createItem()] }))

  const pickers = (
    <>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
        aria-label="Foto struk"
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
        aria-label="Pilih foto struk dari galeri"
      />
    </>
  )

  if (scanning) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-4 py-16 text-center"
      >
        <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-foreground">Membaca struk...</p>
          <p className="mt-1 text-sm text-muted-foreground">Item dan harganya terisi otomatis sebentar lagi</p>
        </div>
      </div>
    )
  }

  if (draft.items.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {pickers}
        {scanError && <ErrorBanner title="Struk belum terbaca" message={scanError} />}
        <div className="flex flex-col items-center gap-5 rounded-xl border border-dashed border-input bg-card px-4 py-10 text-center">
          <Camera className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-base font-semibold text-foreground">Mulai dari foto struk</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Item, pajak, dan service terisi sendiri. Kamu tinggal cek.
            </p>
          </div>
          <div className="grid w-full max-w-xs gap-2">
            <Button type="button" onClick={() => cameraRef.current?.click()} className="h-12 rounded-lg shadow-none">
              <Camera className="h-4 w-4" aria-hidden="true" />
              Foto struk
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => galleryRef.current?.click()}
                className="h-11 rounded-lg shadow-none"
              >
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                Galeri
              </Button>
              <Button type="button" variant="outline" onClick={addItem} className="h-11 rounded-lg shadow-none">
                <PencilLine className="h-4 w-4" aria-hidden="true" />
                Isi manual
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {pickers}
      {scanError && <ErrorBanner title="Struk belum terbaca" message={scanError} />}

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">Detail struk</h2>
          <Button
            type="button"
            variant="ghost"
            onClick={() => galleryRef.current?.click()}
            className="-mr-2 h-11 rounded-lg px-3 md:h-9"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Scan struk
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Nama tempat">
            <input
              type="text"
              value={draft.merchant}
              maxLength={120}
              onChange={(e) => onChange((prev) => ({ ...prev, merchant: e.target.value }))}
              placeholder="Mis. Warung Sate Pak Budi"
              className={FIELD_CLASS}
            />
          </FormField>
          <FormField label="Tanggal">
            <input
              type="date"
              value={draft.date}
              max={today}
              onChange={(e) => onChange((prev) => ({ ...prev, date: e.target.value }))}
              className={cn(FIELD_CLASS, 'tabular-nums')}
            />
          </FormField>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <h2 className="px-4 pt-4 text-base font-semibold text-foreground md:px-5">
          Item <span className="font-normal tabular-nums text-muted-foreground">{draft.items.length}</span>
        </h2>
        <ul className="divide-y divide-border">
          {draft.items.map((item, index) => (
            <ItemRow
              key={item.id}
              item={item}
              index={index}
              onEdit={(field, value) => updateItem(item.id, field, value)}
              onRemove={() =>
                onChange((prev) => ({ ...prev, items: prev.items.filter((other) => other.id !== item.id) }))
              }
            />
          ))}
        </ul>
        <div className="border-t border-border p-2">
          <Button
            type="button"
            variant="ghost"
            onClick={addItem}
            disabled={draft.items.length >= MAX_SPLIT_ITEMS}
            className="h-11 w-full rounded-lg text-primary"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah item
          </Button>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <h2 className="text-base font-semibold text-foreground">Biaya & total</h2>
        <div className="grid grid-cols-2 gap-4">
          {FEES.map(({ key, label }) => (
            <FormField key={key} label={`${label} (Rp)`}>
              <MoneyInput value={draft[key]} onChange={(value) => onChange((prev) => ({ ...prev, [key]: value }))} />
            </FormField>
          ))}
        </div>
        <div className="space-y-4 border-t border-border pt-4">
          <p className="flex justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Subtotal item</span>
            <span className="font-medium tabular-nums text-foreground">{formatRupiah(subtotal)}</span>
          </p>
          <FormField label="Total yang dibayar (Rp)">
            <MoneyInput
              value={draft.totalOverride ?? String(Math.max(computed, 0))}
              onChange={(value) => onChange((prev) => ({ ...prev, totalOverride: value }))}
              className="text-lg font-semibold md:text-lg"
            />
          </FormField>
          {receiptGap > 0 && (
            <GapNotice
              label={`Selisih ${formatRupiah(receiptGap)} dari struk`}
              hint={`Total di struk ${formatRupiah(draft.receiptTotal ?? 0)}. Mungkin ada item yang terlewat.`}
              action="Pakai total struk"
              onAction={() => onChange((prev) => ({ ...prev, totalOverride: String(prev.receiptTotal ?? '') }))}
            />
          )}
          {computedGap > 0 && (
            <GapNotice
              label={`Selisih ${formatRupiah(computedGap)} dari hitungan`}
              hint="Selisihnya ikut dibagi sesuai porsi masing-masing."
              action="Pakai hitungan"
              onAction={() => onChange((prev) => ({ ...prev, totalOverride: null }))}
            />
          )}
        </div>
      </section>
    </div>
  )
}

function ItemRow({
  item,
  index,
  onEdit,
  onRemove,
}: {
  item: DraftItem
  index: number
  onEdit: (field: 'name' | 'quantity' | 'unitPrice' | 'totalPrice', value: string) => void
  onRemove: () => void
}) {
  return (
    <li className="space-y-3 px-4 py-4 md:px-5">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={item.name}
          maxLength={120}
          onChange={(e) => onEdit('name', e.target.value)}
          aria-label={`Nama item ${index + 1}`}
          placeholder="Nama item"
          className={cn(FIELD_CLASS, 'font-medium')}
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Hapus ${item.name || `item ${index + 1}`}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-expense"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="grid grid-cols-[4rem_1fr_1fr] gap-2">
        <FormField label="Jumlah">
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={item.quantity}
            onChange={(e) => onEdit('quantity', e.target.value.replace(/[^\d.,]/g, '').slice(0, 6))}
            className={cn(FIELD_CLASS, 'tabular-nums')}
          />
        </FormField>
        <FormField label="Harga satuan">
          <MoneyInput value={item.unitPrice} onChange={(value) => onEdit('unitPrice', value)} />
        </FormField>
        <FormField label="Total">
          <MoneyInput
            value={item.totalPrice}
            onChange={(value) => onEdit('totalPrice', value)}
            className="font-semibold"
          />
        </FormField>
      </div>
    </li>
  )
}

function GapNotice({
  label,
  hint,
  action,
  onAction,
}: {
  label: string
  hint: string
  action: string
  onAction: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 p-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-sm font-semibold tabular-nums text-foreground">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      </div>
      <Button type="button" variant="outline" onClick={onAction} className="h-11 rounded-lg shadow-none md:h-9">
        {action}
      </Button>
    </div>
  )
}
