'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { CheckCircle2, Clock, ExternalLink, Loader2, QrCode, RotateCcw } from 'lucide-react'
import { HostedPayment } from '@/components/billing/HostedPayment'
import { QrisPayment } from '@/components/billing/QrisPayment'
import { FIELD_CLASS } from '@/components/shared/FormDialog'
import { Button } from '@/components/ui/button'
import {
  PAYMENT_NOT_CONFIGURED_MESSAGE,
  PLAN,
  PLAN_DISCOUNT_PERCENT,
  isValidEmail,
  type CheckoutOrder,
} from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'
import { cn } from '@/lib/utils'

const POLL_INTERVAL_MS = 3000
/** Every nth poll asks Fintar itself, in case its webhook never arrives. */
const REFRESH_EVERY = 5
/** Long enough to wait for a parallel request and then try both providers. */
const REQUEST_TIMEOUT_MS = 60_000

const NETWORK_ERROR = 'Koneksi bermasalah. Periksa internet kamu lalu coba lagi.'
const NOT_RECEIVED = 'Pembayaran belum kami terima. Kalau kamu baru saja bayar, tunggu sebentar lalu cek lagi.'

/** Main and secondary buttons on the hero surface, which is dark in both themes. */
const HERO_BUTTON = 'h-12 w-full bg-hero-accent text-base text-hero shadow-none hover:bg-hero-accent/90'
const HERO_BUTTON_SECONDARY =
  'h-11 w-full border border-hero-foreground/25 bg-transparent text-hero-foreground shadow-none hover:bg-hero-foreground/10'

type Phase = 'offer' | 'email' | 'qr' | 'expired' | 'failed' | 'paid'

/** The order's current state, or null when it can't be fetched. */
async function fetchOrder(orderId: string, refresh: boolean): Promise<CheckoutOrder | null> {
  try {
    const res = await fetch(`/api/payments/${orderId}${refresh ? '?refresh=1' : ''}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return res.ok ? await res.json() : null
  } catch {
    return null
  }
}

interface Props {
  configured: boolean
  /** The account has no real email yet, so ask for one before paying. */
  needsEmail: boolean
  defaultEmail: string
  /** An order from an earlier visit that can still be paid. */
  initialOrder: CheckoutOrder | null
}

export function PlanCheckout({ configured, needsEmail, defaultEmail, initialOrder }: Props) {
  const [phase, setPhase] = useState<Phase>(initialOrder ? 'qr' : 'offer')
  const [order, setOrder] = useState<CheckoutOrder | null>(initialOrder)
  const [email, setEmail] = useState(defaultEmail)
  const [creating, setCreating] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const creatingRef = useRef(false)
  const cardRef = useRef<HTMLElement>(null)
  const orderId = order?.id

  /** Move to the phase that matches a fetched order. A pending one changes nothing. */
  const applyStatus = useCallback((latest: CheckoutOrder) => {
    if (latest.status === 'pending') return
    setError('')
    setPhase(latest.status)
  }, [])

  // Follow the order while its QR or payment link is on screen.
  useEffect(() => {
    if (phase !== 'qr' || !orderId) return
    let cancelled = false
    let polls = 0
    let timer: number

    const check = async (refresh: boolean) => {
      const latest = await fetchOrder(orderId, refresh)
      if (!cancelled && latest) applyStatus(latest)
    }
    const poll = async () => {
      polls += 1
      await check(polls % REFRESH_EVERY === 0)
      if (!cancelled) timer = window.setTimeout(poll, POLL_INTERVAL_MS)
    }
    timer = window.setTimeout(poll, POLL_INTERVAL_MS)

    // Coming back from the bank app is when the payment is most likely done.
    const handleVisible = () => {
      if (document.visibilityState === 'visible') void check(true)
    }
    document.addEventListener('visibilitychange', handleVisible)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', handleVisible)
    }
  }, [phase, orderId, applyStatus])

  const createPayment = async () => {
    // State updates too late to stop the second half of a double click.
    if (creatingRef.current) return
    creatingRef.current = true
    setCreating(true)
    setError('')
    try {
      const trimmedEmail = email.trim()
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(needsEmail && trimmedEmail ? { email: trimmedEmail } : {}),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      const data = await res.json().catch(() => null)
      if (res.ok && data?.entitled) {
        setPhase('paid')
      } else if (res.ok && data?.status === 'pending' && (data.qrString || data.checkoutUrl)) {
        setOrder({
          id: data.orderId,
          amount: data.amount,
          status: data.status,
          qrString: data.qrString,
          checkoutUrl: data.checkoutUrl,
          expiresAt: data.expiresAt,
        })
        setPhase('qr')
        cardRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      } else {
        if (res.status === 422) setPhase('email')
        setError(typeof data?.error === 'string' ? data.error : 'Gagal membuat pembayaran QRIS. Coba lagi.')
      }
    } catch {
      setError(NETWORK_ERROR)
    } finally {
      creatingRef.current = false
      setCreating(false)
    }
  }

  const handlePay = () => {
    if (needsEmail && !isValidEmail(email.trim())) {
      setError('')
      setPhase('email')
      return
    }
    void createPayment()
  }

  const handleEmailSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!isValidEmail(email.trim())) {
      setError('Format email belum benar. Periksa lagi ya.')
      return
    }
    void createPayment()
  }

  const handleCheck = async () => {
    if (!orderId || checking) return
    setChecking(true)
    setError('')
    const latest = await fetchOrder(orderId, true)
    setChecking(false)
    if (!latest) setError(NETWORK_ERROR)
    else if (latest.status === 'paid') applyStatus(latest)
    else if (phase === 'qr' && latest.status !== 'pending') applyStatus(latest)
    else setError(NOT_RECEIVED)
  }

  const handleExpire = useCallback(async () => {
    if (!orderId) return
    // It may have been paid in the final seconds.
    const latest = await fetchOrder(orderId, true)
    setPhase((current) => {
      if (current !== 'qr') return current
      return latest?.status === 'paid' ? 'paid' : 'expired'
    })
  }, [orderId])

  const errorText = error && (
    <p role="alert" className="text-sm text-hero-expense">
      {error}
    </p>
  )
  // An order paid on SumoPod's page never had a QR here.
  const paymentNoun = order && !order.qrString ? 'pembayaran' : 'QR'
  const spinner = <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />

  return (
    <section
      ref={cardRef}
      aria-label={`Paket ${PLAN.name}`}
      className="scroll-mt-4 rounded-2xl bg-hero p-5 text-hero-foreground sm:p-7"
    >
      {phase === 'paid' ? (
        <div role="status" className="py-4 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-hero-accent" aria-hidden="true" />
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">Pembayaran berhasil!</h2>
          <p className="mt-2 text-sm text-hero-muted">Akses kamu sudah aktif, selamanya.</p>
          <Button asChild className={cn(HERO_BUTTON, 'mt-6')}>
            {/* A full load: the router may still hold the redirect to this page. */}
            <a href="/">Mulai pakai SaquIn</a>
          </Button>
        </div>
      ) : phase === 'qr' && order?.qrString ? (
        <>
          <QrisPayment order={order} onExpire={handleExpire} />
          <div className="mt-5 space-y-3">
            {errorText}
            <Button
              type="button"
              onClick={() => void handleCheck()}
              disabled={checking}
              className={HERO_BUTTON_SECONDARY}
            >
              {checking && spinner}
              {checking ? 'Mengecek...' : 'Cek status'}
            </Button>
            {order.checkoutUrl && (
              <Button asChild className={HERO_BUTTON_SECONDARY}>
                <a href={order.checkoutUrl} target="_blank" rel="noopener noreferrer">
                  Buka halaman pembayaran
                </a>
              </Button>
            )}
          </div>
        </>
      ) : phase === 'qr' && order?.checkoutUrl ? (
        <>
          <HostedPayment order={order} onExpire={handleExpire} />
          <div className="mt-5 space-y-3">
            {errorText}
            <Button asChild className={HERO_BUTTON}>
              <a href={order.checkoutUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-5 w-5" aria-hidden="true" />
                Buka halaman pembayaran
              </a>
            </Button>
            <Button
              type="button"
              onClick={() => void handleCheck()}
              disabled={checking}
              className={HERO_BUTTON_SECONDARY}
            >
              {checking && spinner}
              {checking ? 'Mengecek...' : 'Cek status'}
            </Button>
          </div>
        </>
      ) : phase === 'expired' || phase === 'failed' ? (
        <div className="py-4 text-center">
          <Clock className="mx-auto h-12 w-12 text-hero-warning" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-semibold tracking-tight">
            {phase === 'failed'
              ? 'Pembayaran gagal'
              : paymentNoun === 'QR'
                ? 'QR kedaluwarsa'
                : 'Pembayaran kedaluwarsa'}
          </h2>
          <p className="mt-2 text-sm text-hero-muted">
            Belum bayar? Buat {paymentNoun} baru. Sudah telanjur bayar? Cek statusnya dulu, jangan bayar dua kali.
          </p>
          <div className="mt-6 space-y-3">
            {errorText}
            <Button type="button" onClick={handlePay} disabled={creating || checking} className={HERO_BUTTON}>
              {creating ? spinner : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
              {creating ? `Menyiapkan ${paymentNoun}...` : `Buat ${paymentNoun} baru`}
            </Button>
            <Button
              type="button"
              onClick={() => void handleCheck()}
              disabled={creating || checking}
              className={HERO_BUTTON_SECONDARY}
            >
              {checking && spinner}
              {checking ? 'Mengecek...' : 'Cek status'}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="inline-flex rounded-md bg-hero-accent px-2.5 py-1 text-xs font-semibold text-hero">
            Promo peluncuran · slot terbatas
          </p>
          <h2 className="mt-5 text-base font-semibold">{PLAN.name}</h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="text-[44px] font-semibold leading-tight tracking-tight tabular-nums text-hero-accent">
              {formatRupiah(PLAN.price)}
            </span>
            <s className="text-lg tabular-nums text-hero-muted">
              <span className="sr-only">Harga normal </span>
              {formatRupiah(PLAN.priceNormal)}
            </s>
          </p>
          <p className="mt-1 text-sm text-hero-muted">Sekali bayar, akses selamanya</p>

          <div className="mt-6 border-t border-hero-foreground/15 pt-6">
            {!configured ? (
              <p role="status" className="text-sm font-medium text-hero-warning">
                {PAYMENT_NOT_CONFIGURED_MESSAGE} Coba lagi nanti ya.
              </p>
            ) : phase === 'email' ? (
              <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Email untuk bukti pembayaran</span>
                  <input
                    type="email"
                    name="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoFocus
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="nama@email.com"
                    aria-invalid={error ? true : undefined}
                    className={FIELD_CLASS}
                  />
                </label>
                {errorText}
                <Button type="submit" disabled={creating} className={HERO_BUTTON}>
                  {creating && spinner}
                  {creating ? 'Menyiapkan QR...' : 'Lanjut ke QRIS'}
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                {errorText}
                <Button type="button" onClick={handlePay} disabled={creating} className={HERO_BUTTON}>
                  {creating ? spinner : <QrCode className="h-5 w-5" aria-hidden="true" />}
                  {creating ? 'Menyiapkan QR...' : error ? 'Coba lagi' : 'Bayar dengan QRIS'}
                </Button>
                <p className="text-center text-xs text-hero-muted">
                  Bisa dari GoPay, OVO, DANA, ShopeePay, atau m-banking
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
