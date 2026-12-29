'use client'

import Link from 'next/link'
import { Bot, Camera, PieChart, Plus, Users, type LucideIcon } from 'lucide-react'
import { useQuickAdd } from '@/context/QuickAddContext'

const LINKS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/scanner', label: 'Scan struk', icon: Camera },
  { href: '/split-bill', label: 'Split Bill', icon: Users },
  { href: '/advisor', label: 'AI Advisor', icon: Bot },
  { href: '/budgets', label: 'Anggaran', icon: PieChart },
]

const ACTION_CLASS =
  'flex min-h-16 w-full flex-col items-center justify-center gap-1.5 rounded-lg px-1 py-2 text-center text-xs font-medium leading-tight text-foreground transition-colors hover:bg-surface-2 focus-visible:-outline-offset-2'

/** Shortcuts to the main features. Meant for below lg: the Sidebar lists them all on desktop. */
export function QuickActions() {
  const openQuickAdd = useQuickAdd()

  return (
    <nav aria-label="Aksi cepat" className="rounded-xl border border-border bg-card p-1.5">
      <ul className="grid grid-cols-5">
        <li>
          <button type="button" onClick={openQuickAdd} className={ACTION_CLASS}>
            <Plus className="h-5 w-5 text-primary" aria-hidden="true" />
            Catat
          </button>
        </li>
        {LINKS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className={ACTION_CLASS}>
              <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
