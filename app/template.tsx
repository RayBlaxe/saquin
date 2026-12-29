'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { motion, useReducedMotion } from 'framer-motion'

/** Set once the first page has mounted. Never set on the server, where effects don't run. */
let firstPageShown = false

function PageTransition({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion()
  // The first page renders as is: fading it in would delay the server-rendered content.
  const [animateIn] = useState(() => firstPageShown)

  useEffect(() => {
    firstPageShown = true
  }, [])

  return (
    <motion.div
      initial={animateIn && !reducedMotion ? { opacity: 0, y: 4 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      // Passes on the fixed height AppShell gives the advisor; elsewhere it resolves to auto.
      className="h-full"
    >
      {children}
    </motion.div>
  )
}

/** Short fade between routes. Keyed by pathname because Next only remounts this per top-level segment. */
export default function Template({ children }: { children: ReactNode }) {
  return <PageTransition key={usePathname()}>{children}</PageTransition>
}
