'use client'

import type { PointerEvent } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'framer-motion'
import { Bot, ChartPie, ScanLine, Users, type LucideIcon } from 'lucide-react'
import { PhoneFrame } from '@/components/landing/PhoneFrame'
import { cn } from '@/lib/utils'

/**
 * From `sm` up the tags float around the phone. Where they reach over its edge,
 * they sit level with the status bar or a gap in the shot, never over its text.
 * `depth` is how far the pointer moves them.
 */
const TAGS: { icon: LucideIcon; label: string; position: string; depth: number }[] = [
  { icon: ChartPie, label: 'Anggaran 50/30/20', position: 'sm:-left-8 sm:top-[8%] lg:-left-14 xl:-left-16', depth: 14 },
  { icon: Users, label: 'Split Bill', position: 'sm:right-0 sm:top-[33%]', depth: 20 },
  { icon: Bot, label: 'AI Advisor', position: 'sm:left-0 sm:top-[47%] lg:-left-3', depth: 20 },
  { icon: ScanLine, label: 'Scan Struk', position: 'sm:right-0 sm:top-[67.5%]', depth: 14 },
]

const EASE = [0.22, 1, 0.36, 1] as const
const SPRING = { stiffness: 90, damping: 20, mass: 0.6 }

interface FeatureTagProps {
  tag: (typeof TAGS)[number]
  index: number
  pointerX: MotionValue<number>
  pointerY: MotionValue<number>
}

function FeatureTag({ tag: { icon: Icon, label, position, depth }, index, pointerX, pointerY }: FeatureTagProps) {
  const x = useTransform(pointerX, (v) => v * depth)
  const y = useTransform(pointerY, (v) => v * depth)

  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.5 + index * 0.12, ease: EASE }}
      className={cn('sm:absolute', position)}
    >
      <motion.div
        style={{ x, y }}
        className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-hero-foreground/20 bg-hero/80 px-3 py-1.5 text-xs font-medium text-hero-foreground shadow-lg shadow-black/30 backdrop-blur-md sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm"
      >
        <Icon className="h-3.5 w-3.5 text-hero-accent sm:h-4 sm:w-4" aria-hidden="true" />
        {label}
      </motion.div>
    </motion.li>
  )
}

/** The page's one entrance: the phone rises and turns into place, then its tags appear. */
export function HeroVisual() {
  const reducedMotion = useReducedMotion()
  // Pointer position inside the visual, from -0.5 to 0.5 on each axis.
  const targetX = useMotionValue(0)
  const targetY = useMotionValue(0)
  const pointerX = useSpring(targetX, SPRING)
  const pointerY = useSpring(targetY, SPRING)
  const rotateY = useTransform(pointerX, (v) => v * 12)
  const rotateX = useTransform(pointerY, (v) => v * -8)

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    targetX.set((event.clientX - box.left) / box.width - 0.5)
    targetY.set((event.clientY - box.top) / box.height - 0.5)
  }

  const resetPointer = () => {
    targetX.set(0)
    targetY.set(0)
  }

  return (
    <div
      onPointerMove={followPointer}
      onPointerLeave={resetPointer}
      className="relative mx-auto w-full max-w-[540px] pb-14 pt-12 lg:py-16"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-[8%] inset-y-[14%] rounded-full bg-hero-accent/15 blur-3xl"
      />
      <div className="relative perspective-[1400px]">
        {/* Only moves, never fades: the shot is the largest paint and must not wait for JS. */}
        <motion.div
          initial={{ y: 40, rotateY: -14 }}
          animate={{ y: 0, rotateY: 0 }}
          transition={{ duration: 1, ease: EASE }}
          className="transform-3d"
        >
          <div className="animate-float transform-3d">
            <motion.div style={{ rotateX, rotateY }} className="transform-3d">
              <PhoneFrame
                priority
                src="/mockups/hero-phone.webp"
                alt="Dashboard SaquIn di HP: uang aman dibelanjakan hari ini Rp 443.503, anggaran harian, dan alokasi 50/30/20"
                className="mx-auto w-[250px] rotate-x-3 -rotate-y-9 rotate-z-1 sm:w-[290px] sm:rotate-x-6 sm:-rotate-y-16 sm:rotate-z-[1.5deg] lg:w-[280px] xl:w-[310px]"
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
      <ul
        aria-label="Termasuk di SaquIn"
        className="relative mt-10 flex flex-wrap justify-center gap-2 sm:absolute sm:inset-0 sm:mt-0 sm:block"
      >
        {TAGS.map((tag, i) => (
          <FeatureTag key={tag.label} tag={tag} index={i} pointerX={pointerX} pointerY={pointerY} />
        ))}
      </ul>
    </div>
  )
}
