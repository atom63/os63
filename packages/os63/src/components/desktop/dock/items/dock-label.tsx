import { AnimatePresence, type MotionValue, motion } from 'motion/react'
import { memo, useEffect, useState } from 'react'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'

interface DockLabelProps {
  children: React.ReactNode
  isHovered?: MotionValue<number>
  isMobile: boolean
  showLabels: OsLauncherBehavior['showLabels']
  suppressTooltip?: boolean
}

function DockLabelComponent({
  children,
  isHovered,
  isMobile,
  showLabels,
  suppressTooltip,
}: DockLabelProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    if (!isHovered || isMobile) {
      return
    }
    const unsubscribe = isHovered.on('change', latest => {
      setIsVisible(latest === 1)
    })
    return () => unsubscribe()
  }, [isHovered, isMobile])

  if (isMobile || showLabels === 'never') {
    return null
  }

  const shouldShow = (showLabels === 'always' || isVisible) && !suppressTooltip

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="border-border/50 bg-popover/95 text-popover-foreground shadow-elevation-1 absolute -top-10 left-1/2 w-fit -translate-x-1/2 rounded-md border px-2.5 py-1 text-sm whitespace-nowrap backdrop-blur-md"
          data-slot="os-launcher-label"
          exit={{ opacity: 0, y: 4 }}
          initial={{ opacity: 0, y: 4 }}
          role="tooltip"
          transition={{ duration: 0.15, ease: 'easeOut' }}
        >
          <motion.span
            animate={{ filter: 'blur(0px)' }}
            exit={{ filter: 'blur(4px)' }}
            initial={{ filter: 'blur(4px)' }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {children}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export const DockLabel = memo(DockLabelComponent)
