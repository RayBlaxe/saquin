'use client'

import { useCallback, useEffect, useState } from 'react'
import { friendlyTransactionError } from '@/lib/errorMessages'
import { fetchSplitBills } from '@/lib/queries'
import { subscribeToRefresh } from '@/lib/realtimeEvents'
import type { SplitBillDetail, SplitBillParticipant, SplitBillSummary } from '@/types'

export function useSplitBills() {
  const [bills, setBills] = useState<SplitBillSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setBills(await fetchSplitBills())
    } catch (e) {
      setError(friendlyTransactionError(e, 'Split bill gagal dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { bills, loading, error, refetch: load }
}

export function useSplitBill(id: string) {
  const [detail, setDetail] = useState<SplitBillDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setDetail(await splitBillRequest<SplitBillDetail>(`/api/split-bill/${id}`))
    } catch (e) {
      setError(friendlyTransactionError(e, 'Split bill gagal dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
    // Deleting the recorded transaction makes the bill recordable again.
    return subscribeToRefresh(load, ['transactions'])
  }, [load])

  const setPaid = useCallback(
    async (participantId: string, paid: boolean) => {
      const { participant } = await splitBillRequest<{ participant: SplitBillParticipant }>(
        `/api/split-bill/${id}`,
        'PATCH',
        { participantId, paid }
      )
      setDetail(
        (prev) =>
          prev && {
            ...prev,
            participants: prev.participants.map((p) => (p.id === participant.id ? participant : p)),
          }
      )
    },
    [id]
  )

  return { detail, loading, error, refetch: load, setPaid }
}

export class SplitBillRequestError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

/** Call a split bill route. Throws with the server's message, even when the body isn't JSON. */
export async function splitBillRequest<T>(
  url: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: unknown
): Promise<T> {
  const isForm = body instanceof FormData
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data) {
    const fallback =
      res.status === 413
        ? 'Ukuran gambar terlalu besar. Maksimal 5MB.'
        : 'Terjadi kendala. Coba lagi beberapa saat.'
    const message =
      res.status === 401
        ? 'Sesi kamu berakhir. Silakan masuk lagi.'
        : typeof data?.error === 'string'
          ? data.error
          : fallback
    throw new SplitBillRequestError(message, res.status)
  }
  return data as T
}
