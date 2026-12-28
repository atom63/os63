import { cn } from '@atom63/os63/windowing'
import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

interface NarrowPageProps {
  /** Turn it on when a person opens or leaves the page, so a new or resized window does not slide. */
  canSlide: boolean
  children: ReactNode
  /** Whether the window has room for one thing at a time. */
  isNarrow: boolean
  isOpen: boolean
}

/**
 * The page beside a list. In a narrow window it slides over the list, and back out the way it came;
 * put it after the list, in a `relative` box. It is one element in both layouts, so a resize keeps
 * what is typed and where it was scrolled to.
 */
export function NarrowPage({ canSlide, children, isNarrow, isOpen }: NarrowPageProps) {
  const prefersReducedMotion = useReducedMotion()
  const isAway = isNarrow && !isOpen
  return (
    <motion.div
      animate={{ x: isAway ? '100%' : 0 }}
      className={cn(
        'bg-background flex min-w-0 flex-col',
        isNarrow ? 'absolute inset-0 z-10' : 'flex-1'
      )}
      inert={isAway}
      initial={false}
      transition={
        canSlide && isNarrow && !prefersReducedMotion
          ? { type: 'spring', damping: 30, stiffness: 300 }
          : { duration: 0 }
      }
    >
      {children}
    </motion.div>
  )
}
