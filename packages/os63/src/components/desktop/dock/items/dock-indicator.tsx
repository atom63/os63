import { MOTION_SPRING } from '@atom63/styles/motion'
import { AnimatePresence, motion } from 'motion/react'
import { memo } from 'react'
import { cn } from '../../../../core/cn'

interface DockIndicatorProps {
  isFocused: boolean
  isMinimized: boolean
  isRunning: boolean
}

function DockIndicatorComponent({ isRunning, isMinimized, isFocused }: DockIndicatorProps) {
  if (!isRunning) {
    return null
  }

  const isActive = isFocused && !isMinimized

  return (
    <div
      className="pointer-events-none absolute inset-x-0 -bottom-1.5 flex justify-center"
      data-slot="os-launcher-indicator-track"
    >
      <AnimatePresence>
        <motion.div
          animate={{
            width: isActive
              ? 'var(--os-launcher-indicator-width-active, 1rem)'
              : 'var(--os-launcher-indicator-width-inactive, 0.5rem)',
            opacity: 1,
            scale: 1,
            transition: MOTION_SPRING.springy,
          }}
          className={cn('h-1 rounded-full', isActive ? 'bg-primary' : 'bg-muted-foreground/30')}
          data-active={isActive ? '' : undefined}
          data-slot="os-launcher-indicator"
          exit={{
            scale: 0,
            opacity: 0,
            transition: {
              duration: 0.15,
              ease: [0.4, 0, 1, 1] as const,
            },
          }}
          initial={{
            scale: 0,
            opacity: 0,
          }}
        />
      </AnimatePresence>
    </div>
  )
}

export const DockIndicator = memo(DockIndicatorComponent)
