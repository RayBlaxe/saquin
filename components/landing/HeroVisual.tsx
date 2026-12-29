'use client'

import { motion } from 'framer-motion'
import { Bot, QrCode, Users, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Placed in the empty margins of the shot, clear of the phone's screen. */
const TAGS: { icon: LucideIcon; label: string; position: string }[] = [
  { icon: Bot, label: 'AI Advisor', position: 'left-2 top-[27%] sm:left-[4%]' },
  { icon: Users, label: 'Split Bill', position: 'right-2 top-[44%] sm:right-[4%]' },
  { icon: QrCode, label: 'QRIS', position: 'left-4 top-[66%] sm:left-[8%]' },
]

const EASE = [0.22, 1, 0.36, 1] as const

/** The page's one entrance: the phone rises, then its tags appear. */
export function HeroVisual() {
  return (
    <div className="relative -mx-5 sm:mx-auto sm:w-full sm:max-w-[540px]">
      <div
        aria-hidden="true"
        className="absolute inset-x-[10%] inset-y-[15%] rounded-full bg-hero-accent/10 blur-3xl"
      />
      {/* Only moves, never fades: the shot is the largest paint and must not wait for JS. */}
      <motion.div initial={{ y: 32 }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
        <img
          src="/mockups/hero-phone.webp"
          alt="Dashboard SaquIn di HP: total saldo Rp 12.450.000, diagram alokasi pengeluaran, dan daftar transaksi terbaru"
          width={768}
          height={1376}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="relative aspect-[2/3] h-auto w-full object-cover mask-x-from-70% mask-x-to-100% mask-y-from-88% mask-y-to-100%"
        />
      </motion.div>
      <ul aria-label="Termasuk di SaquIn">
        {TAGS.map(({ icon: Icon, label, position }, i) => (
          <motion.li
            key={label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5 + i * 0.12, ease: EASE }}
            className={cn(
              'absolute flex items-center gap-1.5 rounded-full border border-hero-foreground/25 bg-hero-foreground/[0.08] px-2.5 py-1.5 text-xs font-medium text-hero-foreground backdrop-blur-md sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm',
              position
            )}
          >
            <Icon className="h-3.5 w-3.5 text-hero-accent sm:h-4 sm:w-4" aria-hidden="true" />
            {label}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
