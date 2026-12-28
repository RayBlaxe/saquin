'use client'

import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'

export function BillingHeader({ username }: { username?: string }) {
  const { logout } = useAuth()
  return (
    <header className="flex items-center justify-between gap-3">
      <div className="flex shrink-0 items-center gap-2.5">
        <img src="/icons/icon.svg" alt="" width={32} height={32} className="h-8 w-8" />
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
