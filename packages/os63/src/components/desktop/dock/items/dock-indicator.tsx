import { MOTION_SPRING } from '@atom63/styles/motion'
import { AnimatePresence, motion } from 'motion/react'
import { memo } from 'react'
import { cn } from '../../../../core/cn'
import { useOs63 } from '../../../../provider'

interface DockIndicatorProps {
  isFocused: boolean
  isMinimized: boolean
  isRunning: boolean
}

function DockIndicatorComponent({ isRunning, isMinimized, isFocused }: DockIndicatorProps) {
  const { themeBehavior } = useOs63()
  if (!isRunning) {
    return null
  }

  // A taskbar marks the app in front; a Dock only says which apps are open.
  const isTaskbar = themeBehavior.launcher.variant === 'taskbar'
  const isActive = isTaskbar && isFocused && !isMinimized

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 flex justify-center',
        isTaskbar ? '-bottom-1.5' : '-bottom-1'
      )}
      data-slot="os-launcher-indicator-track"
    >
      <AnimatePresence>
        <motion.div
          animate={{
            width: isActive
              ? 'var(--os-launcher-indicator-width-active, 1rem)'
              : isTaskbar
                ? 'var(--os-launcher-indicator-width-inactive, 0.5rem)'
                : 'var(--os-launcher-indicator-width-inactive, 0.25rem)',
            opacity: 1,
            scale: 1,
            transition: MOTION_SPRING.springy,
          }}
          className={cn(
            'h-1 rounded-full',
            isActive
              ? 'bg-primary'
              : isTaskbar
                ? 'text-muted-foreground/30 bg-current'
                : 'text-foreground/80 bg-current'
          )}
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
