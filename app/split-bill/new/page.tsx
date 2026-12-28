'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { AssignStep } from '@/components/split-bill/AssignStep'
import {
  createDraft,
  createPerson,
  getDraftTotals,
  getUnassignedCount,
  isBlankItem,
  removePerson,
  toPayload,
  validateReceipt,
} from '@/components/split-bill/draft'
import { EMPTY_PERSON_FORM, PeopleStep, type PersonForm } from '@/components/split-bill/PeopleStep'
import { ReceiptStep } from '@/components/split-bill/ReceiptStep'
import { StepIndicator } from '@/components/split-bill/StepIndicator'
import { SummaryStep } from '@/components/split-bill/SummaryStep'
import { FormError } from '@/components/shared/FormDialog'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { showToast } from '@/components/ui/toast'
import { splitBillRequest } from '@/hooks/useSplitBills'
import { parseContact } from '@/lib/contacts'
import { friendlyTransactionError } from '@/lib/errorMessages'
import { formatRupiah } from '@/lib/formatters'

const STEPS = ['Struk', 'Orang', 'Bagi item', 'Ringkasan'] as const
const LAST_STEP = STEPS.length - 1

export default function NewSplitBillPage() {
  const router = useRouter()
  const [today] = useState(() => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }))
  const [draft, setDraft] = useState(() => createDraft(today))
  const [personForm, setPersonForm] = useState<PersonForm>(EMPTY_PERSON_FORM)
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const { total } = getDraftTotals(draft)
  const unassigned = getUnassignedCount(draft)
  const hasContent = draft.items.length > 0

  // Closing the tab halfway would lose the whole draft.
  useEffect(() => {
    if (!hasContent) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasContent])

  const updateDraft: typeof setDraft = (update) => {
    setError('')
    setDraft(update)
  }

  function goTo(next: number) {
    setError('')
    setStep(next)
    window.scrollTo(0, 0)
  }

  /** Add or save the person being typed. Returns false when something is wrong. */
  function commitPerson(): boolean {
    const name = personForm.name.trim()
    const contact = parseContact(personForm.contact)
    const taken = draft.people.some(
      (p) => p.id !== personForm.editingId && p.name.toLowerCase() === name.toLowerCase()
    )
    const nameError = !name ? 'Nama belum diisi.' : taken ? 'Nama ini sudah ada. Bedakan sedikit, ya.' : ''
    if (nameError || !contact.ok) {
      setPersonForm({ ...personForm, nameError, contactError: contact.ok ? '' : contact.error })
      return false
    }
    const values = { name, contact: contact.contact, contactType: contact.contact_type }
    updateDraft((prev) => ({
      ...prev,
      people: personForm.editingId
        ? prev.people.map((p) => (p.id === personForm.editingId ? { ...p, ...values } : p))
        : [...prev.people, createPerson(values)],
    }))
    setPersonForm(EMPTY_PERSON_FORM)
    return true
  }

  function handleNext() {
    if (step === 0) {
      const problem = validateReceipt(draft, today)
      if (problem) return setError(problem)
      setDraft((prev) => ({ ...prev, items: prev.items.filter((item) => !isBlankItem(item)) }))
    }
    if (step === 1) {
      const typing = Boolean(personForm.name.trim() || personForm.contact.trim())
      if (typing && !commitPerson()) return
      if (!typing && draft.people.length < 2) return setError('Tambahkan minimal satu teman dulu.')
    }
    goTo(step + 1)
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const { id } = await splitBillRequest<{ id: string }>('/api/split-bill', 'POST', toPayload(draft))
      showToast('Split bill tersimpan')
      router.replace(`/split-bill/${id}`)
    } catch (err) {
      setError(friendlyTransactionError(err, 'Split bill gagal disimpan. Coba lagi.'))
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Split bill baru" backHref="/split-bill" backLabel="Kembali ke daftar split bill" />
      <StepIndicator steps={STEPS} current={step} onSelect={(index) => !saving && goTo(index)} />

      {step === 0 && <ReceiptStep draft={draft} today={today} onChange={updateDraft} />}
      {step === 1 && (
        <PeopleStep
          people={draft.people}
          form={personForm}
          onFormChange={(form) => {
            setError('')
            setPersonForm(form)
          }}
          onSubmit={commitPerson}
          onRemove={(id) => {
            updateDraft((prev) => removePerson(prev, id))
            if (personForm.editingId === id) setPersonForm(EMPTY_PERSON_FORM)
          }}
        />
      )}
      {step === 2 && <AssignStep draft={draft} onChange={updateDraft} />}
      {step === LAST_STEP && <SummaryStep draft={draft} onChange={updateDraft} />}

      {/* Sits right above the mobile dock (64px) so the next action is always in reach. */}
      {hasContent && (
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 space-y-2 border-t border-border bg-background px-4 py-3 md:-mx-5 md:px-5 lg:bottom-0">
          <FormError message={error} />
          {step >= 2 && unassigned > 0 && (
            <p className="text-sm text-warning">{unassigned} item belum dibagi. Pilih orangnya dulu, ya.</p>
          )}
          <div className="flex items-center gap-3">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => goTo(step - 1)}
                disabled={saving}
                aria-label="Langkah sebelumnya"
                className="h-12 w-12 shrink-0 rounded-lg px-0 shadow-none"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="truncate text-base font-semibold tabular-nums text-foreground">{formatRupiah(total)}</p>
            </div>
            <Button
              type="button"
              onClick={step === LAST_STEP ? handleSave : handleNext}
              disabled={saving || (step >= 2 && unassigned > 0)}
              className="h-12 rounded-lg px-6 shadow-none"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {step === LAST_STEP ? (saving ? 'Menyimpan...' : 'Simpan split bill') : 'Lanjut'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
