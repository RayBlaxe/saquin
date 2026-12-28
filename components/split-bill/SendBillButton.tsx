'use client'

import { useState } from 'react'
import { Copy, Loader2, Mail, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { showToast } from '@/components/ui/toast'
import { splitBillRequest, SplitBillRequestError } from '@/hooks/useSplitBills'
import { formatSplitSubject, isValidEmail, mailtoLink, normalizeWhatsApp, waLink } from '@/lib/contacts'
import { friendlyTransactionError } from '@/lib/errorMessages'
import type { SplitPerson } from '@/lib/splitBillView'
import { cn } from '@/lib/utils'

export async function copyText(text: string, successMessage: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    showToast(successMessage)
    return true
  } catch {
    showToast('Gagal menyalin. Coba lagi.', 'error')
    return false
  }
}

interface Props {
  billId: string
  billName: string
  person: SplitPerson
  /** Short label for tight rows: "WhatsApp" instead of "Kirim WhatsApp". */
  compact?: boolean
  /** Called once the message has been handed over. */
  onSent?: () => void
}

/** Send one person their bill over the channel they have; copy it when they have none. */
export function SendBillButton({ billId, billName, person, compact = false, onSent }: Props) {
  const [sending, setSending] = useState(false)
  const { participant, message } = person
  if (!message) return null

  const { contact, contact_type: type, name } = participant
  const className = cn('h-11 rounded-lg shadow-none', compact ? 'px-3' : 'flex-1')

  const number = type === 'whatsapp' && contact ? normalizeWhatsApp(contact) : null
  if (number) {
    return (
      <Button asChild className={className}>
        <a
          href={waLink(number, message)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onSent}
          aria-label={`Kirim WhatsApp ke ${name}`}
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          {compact ? 'WhatsApp' : 'Kirim WhatsApp'}
        </a>
      </Button>
    )
  }

  if (type === 'email' && contact && isValidEmail(contact)) {
    const email = contact
    const text = message
    const sendEmail = async () => {
      setSending(true)
      try {
        await splitBillRequest(`/api/split-bill/${billId}/send-email`, 'POST', { participantId: participant.id })
        showToast(`Email terkirim ke ${name}`)
        onSent?.()
      } catch (err) {
        if (err instanceof SplitBillRequestError && err.message === 'EMAIL_NOT_CONFIGURED') {
          window.location.href = mailtoLink(email, formatSplitSubject(billName), text)
          showToast('Lanjut kirim lewat aplikasi email kamu', 'info')
          onSent?.()
        } else {
          showToast(friendlyTransactionError(err, 'Email gagal dikirim. Coba lagi.'), 'error')
        }
      } finally {
        setSending(false)
      }
    }
    return (
      <Button
        type="button"
        onClick={sendEmail}
        disabled={sending}
        aria-label={`Kirim email ke ${name}`}
        className={className}
      >
        {sending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Mail className="h-4 w-4" aria-hidden="true" />
        )}
        {compact ? 'Email' : 'Kirim Email'}
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={async () => {
        if (await copyText(message, `Tagihan ${name} disalin`)) onSent?.()
      }}
      aria-label={`Salin tagihan ${name}`}
      className={className}
    >
      <Copy className="h-4 w-4" aria-hidden="true" />
      {compact ? 'Salin' : 'Salin tagihan'}
    </Button>
  )
}
