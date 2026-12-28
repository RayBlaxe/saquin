'use client'

import { useRef } from 'react'
import { Mail, MessageCircle, Pencil, Plus, Trash2 } from 'lucide-react'
import { FIELD_CLASS, FormField } from '@/components/shared/FormDialog'
import { Button } from '@/components/ui/button'
import { detectContactType, formatWhatsAppNumber } from '@/lib/contacts'
import { MAX_SPLIT_PARTICIPANTS } from '@/lib/splitBillInput'
import { cn } from '@/lib/utils'
import { OWNER_ID, type DraftPerson } from './draft'
import { PersonAvatar } from './PersonShare'

/** The add/edit form. Lives in the page so "Lanjut" can commit what's been typed. */
export interface PersonForm {
  editingId: string | null
  name: string
  contact: string
  nameError: string
  contactError: string
}

export const EMPTY_PERSON_FORM: PersonForm = {
  editingId: null,
  name: '',
  contact: '',
  nameError: '',
  contactError: '',
}

interface Props {
  people: DraftPerson[]
  form: PersonForm
  onFormChange: (form: PersonForm) => void
  /** Returns false when the form has errors. */
  onSubmit: () => boolean
  onRemove: (id: string) => void
}

export function PeopleStep({ people, form, onFormChange, onSubmit, onRemove }: Props) {
  const nameRef = useRef<HTMLInputElement>(null)
  const typedType = detectContactType(form.contact)
  const isEmail = typedType === 'email' || form.contact.includes('@')
  const ContactIcon = isEmail ? Mail : MessageCircle
  const isFull = people.length >= MAX_SPLIT_PARTICIPANTS && !form.editingId

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // Back to the name field, ready for the next person.
    if (onSubmit()) nameRef.current?.focus()
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <h2 className="text-base font-semibold text-foreground">
          {form.editingId ? 'Ubah data teman' : 'Siapa aja yang ikut?'}
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Nama" error={form.nameError || undefined}>
            <input
              ref={nameRef}
              type="text"
              value={form.name}
              maxLength={60}
              autoComplete="off"
              enterKeyHint="next"
              onChange={(e) => onFormChange({ ...form, name: e.target.value, nameError: '' })}
              placeholder="Mis. Budi"
              className={FIELD_CLASS}
            />
          </FormField>
          <div className="relative">
            <FormField
              label="No. WhatsApp atau email (opsional)"
              error={form.contactError || undefined}
              hint="Biar tagihannya bisa langsung dikirim"
            >
              <input
                type="text"
                inputMode="email"
                value={form.contact}
                maxLength={254}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => onFormChange({ ...form, contact: e.target.value, contactError: '' })}
                placeholder="0812 3456 7890"
                className={cn(FIELD_CLASS, 'pr-10')}
              />
            </FormField>
            {form.contact.trim() && (
              <ContactIcon
                className="pointer-events-none absolute right-3 top-9 h-4 w-4 text-primary"
                aria-label={isEmail ? 'Terdeteksi sebagai email' : 'Terdeteksi sebagai WhatsApp'}
              />
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            type="submit"
            variant="outline"
            disabled={isFull}
            className="h-11 flex-1 rounded-lg shadow-none sm:flex-none"
          >
            {!form.editingId && <Plus className="h-4 w-4" aria-hidden="true" />}
            {form.editingId ? 'Simpan perubahan' : 'Tambah orang'}
          </Button>
          {form.editingId && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => onFormChange(EMPTY_PERSON_FORM)}
              className="h-11 rounded-lg"
            >
              Batal
            </Button>
          )}
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <h2 className="px-4 pb-2 pt-4 text-base font-semibold text-foreground md:px-5">
          Yang ikut patungan{' '}
          <span className="font-normal tabular-nums text-muted-foreground">{people.length}</span>
        </h2>
        <ul className="divide-y divide-border">
          {people.map((person) => (
            <li key={person.id} className="flex items-center gap-3 px-4 py-3 md:px-5">
              <PersonAvatar name={person.name} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{person.name}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {person.contactType === 'whatsapp' && <MessageCircle className="h-3 w-3 shrink-0" aria-label="WhatsApp" />}
                  {person.contactType === 'email' && <Mail className="h-3 w-3 shrink-0" aria-label="Email" />}
                  <span className="truncate">
                    {person.id === OWNER_ID
                      ? 'Otomatis ikut'
                      : person.contact === null
                        ? 'Tanpa kontak'
                        : person.contactType === 'whatsapp'
                          ? formatWhatsAppNumber(person.contact)
                          : person.contact}
                  </span>
                </p>
              </div>
              {person.id !== OWNER_ID && (
                <div className="-mr-2 flex">
                  <button
                    type="button"
                    onClick={() => {
                      onFormChange({
                        ...EMPTY_PERSON_FORM,
                        editingId: person.id,
                        name: person.name,
                        contact:
                          person.contactType === 'whatsapp' && person.contact
                            ? formatWhatsAppNumber(person.contact)
                            : (person.contact ?? ''),
                      })
                      nameRef.current?.focus()
                    }}
                    aria-label={`Ubah ${person.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(person.id)}
                    aria-label={`Hapus ${person.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-expense"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
