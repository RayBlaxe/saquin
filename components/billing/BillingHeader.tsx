'use client'

import { LogOut, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'

export function BillingHeader({ username }: { username?: string }) {
  const { logout } = useAuth()
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex shrink-0 items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Wallet className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="text-lg font-semibold tracking-tight text-foreground">SaquIn</span>
      </div>
      <div className="flex min-w-0 items-center gap-1">
        {username && <span className="truncate text-sm text-muted-foreground">{username}</span>}
        <Button type="button" variant="ghost" onClick={() => void logout()} className="h-11 shrink-0 rounded-lg px-3">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Keluar
        </Button>
      </div>
    </header>
  )
}
