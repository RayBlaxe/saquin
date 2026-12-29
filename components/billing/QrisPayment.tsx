'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Skeleton } from '@/components/ui/skeleton'
import { PLAN, type CheckoutOrder } from '@/lib/billing'
import { formatRupiah } from '@/lib/formatters'

/** Rendered at 3x its 220px display size so it stays sharp on phones. */
const QR_PIXELS = 660

interface Props {
  order: CheckoutOrder
  /** Called once, when the time to pay runs out. */
  onExpire: () => void
}

export function formatCountdown(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

/** Time left in ms; null until the browser has taken over from the server render. */
export function useTimeLeft(expiresAt: string | null, onExpire: () => void): number | null {
  const [timeLeft, setTimeLeft] = useState<number | null>(null)

  useEffect(() => {
    if (!expiresAt) return
    const end = new Date(expiresAt).getTime()
    let timer: number
    const tick = () => {
      const left = Math.max(end - Date.now(), 0)
      setTimeLeft(left)
      if (left > 0) return
      window.clearInterval(timer)
      onExpire()
    }
    timer = window.setInterval(tick, 1000)
    tick()
    return () => window.clearInterval(timer)
  }, [expiresAt, onExpire])

  return timeLeft
}

export function QrisPayment({ order, onExpire }: Props) {
  const { qrString } = order
  const [qrImage, setQrImage] = useState('')
  const [qrFailed, setQrFailed] = useState(false)
  const timeLeft = useTimeLeft(order.expiresAt, onExpire)

  useEffect(() => {
    if (!qrString) return
    let cancelled = false
    setQrImage('')
    setQrFailed(false)
    QRCode.toDataURL(qrString, { width: QR_PIXELS, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => !cancelled && setQrImage(url))
      .catch((error) => {
        console.error('Failed to render QR', error)
        if (!cancelled) setQrFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [qrString])

  return (
    <div className="text-center">
      <h2 className="text-sm text-hero-muted">
        {PLAN.name} · {PLAN.label}
      </h2>
      <p className="mt-1 text-[32px] font-semibold leading-tight tracking-tight tabular-nums text-hero-accent">
        {formatRupiah(order.amount)}
      </p>

      {/* White in both themes: scanners need dark modules on a light ground. */}
      <div className="mx-auto mt-5 w-fit rounded-2xl bg-white p-3">
        {qrImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrImage} width={220} height={220} alt="Kode QRIS untuk pembayaran SaquIn" />
        ) : qrFailed ? (
          <p className="flex h-[220px] w-[220px] items-center justify-center px-4 text-sm text-slate-700">
            QR gagal ditampilkan. Pakai tombol di bawah untuk membayar.
          </p>
        ) : (
          <Skeleton className="h-[220px] w-[220px] bg-slate-200" />
        )}
      </div>

      <p className="mt-4 text-sm text-hero-muted">
        Bayar sebelum{' '}
        <span role="timer" className="font-semibold tabular-nums text-hero-foreground">
          {timeLeft === null ? '--:--' : formatCountdown(timeLeft)}
        </span>
      </p>

      <p className="mx-auto mt-4 max-w-sm text-pretty text-sm">
        Scan pakai aplikasi bank atau e-wallet apa pun (GoPay, OVO, DANA, ShopeePay, m-banking).
      </p>
      <p className="mx-auto mt-2 max-w-sm text-pretty text-xs text-hero-muted">
        Bayar dari HP ini? Screenshot QR-nya, lalu pilih dari galeri di aplikasi pembayaranmu.
      </p>
      <p role="status" className="mt-4 flex items-center justify-center gap-2 text-xs text-hero-muted">
        <span className="pulse-dot h-2 w-2 rounded-full bg-hero-accent" aria-hidden="true" />
        Menunggu pembayaran. Halaman ini berubah sendiri begitu lunas.
      </p>
    </div>
  )
}
