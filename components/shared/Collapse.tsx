'use client'

import type { ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

interface Props {
  open: boolean
  /** Target of the trigger's aria-controls. */
  id?: string
  role?: 'region' | 'group'
  'aria-label'?: string
  'aria-labelledby'?: string
  /** Keep content in the DOM (and crawlable HTML) while closed. */
  keepMounted?: boolean
  children: ReactNode
}

/**
 * Panel that slides open to its natural height. Its content is only mounted
 * while open, so closed panels stay out of the tab order. The panel clips its
 * overflow: leave ~4px of padding around controls for their focus ring.
 */
export function Collapse({ open, keepMounted = false, children, ...panelProps }: Props) {
  const reducedMotion = useReducedMotion()
  const transition = reducedMotion ? { duration: 0 } : { duration: 0.26, ease: [0.22, 1, 0.36, 1] as const }

  if (keepMounted) {
    return (
      <motion.div
        {...panelProps}
        initial={false}
        animate={{ height: open ? 'auto' : 0 }}
        transition={transition}
        className="overflow-hidden"
        aria-hidden={!open}
        inert={!open}
      >
        <motion.div initial={false} animate={{ opacity: open ? 1 : 0, y: open ? 0 : -4 }} transition={transition}>
          {children}
        </motion.div>
      </motion.div>
    )
  }

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          {...panelProps}
          initial={{ height: 0 }}
          animate={{ height: 'auto' }}
          exit={{ height: 0 }}
          transition={transition}
          className="overflow-hidden"
        >
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={transition}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
