import { motion, useReducedMotion } from 'motion/react'
import { type FocusEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../core/cn'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useOs63 } from '../../../provider'
import { useDockSettings } from '../../../stores/dock-store'
import { useTaskbarSettings } from '../../../stores/taskbar-store'
import { useIsDockMenuOpen } from './dock-menu'

/** Long enough to cross the gap between two icons or slip off the edge and come back. */
const HIDE_DELAY_MS = 220

interface DockShelfProps {
  children: ReactNode
  /** False until the desktop has started, which brings the launcher in. */
  isReady: boolean
  /** A panel that belongs to the launcher is open. */
  keepsShown: boolean
  /** A new shell brings its own launcher, which rises into place. */
  risesAtOnce: boolean
}

/** Where the launcher stands: under the windows' area, or over it when it hides by itself. */
export function DockShelf({ children, isReady, keepsShown, risesAtOnce }: DockShelfProps) {
  const isMobile = useIsMobile()
  const isDock = useOs63().themeBehavior.launcher.variant === 'dock'
  const dockHides = useDockSettings(state => state.autoHides)
  const taskbarHides = useTaskbarSettings(state => state.autoHides)
  const autoHides = (isDock ? dockHides : taskbarHides) && !isMobile
  const isMenuOpen = useIsDockMenuOpen()
  const prefersReducedMotion = useReducedMotion()
  const [isReached, setIsReached] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const isShown = !autoHides || isReached || isFocused || isMenuOpen || keepsShown

  const reach = () => {
    clearTimeout(timer.current)
    setIsReached(true)
  }
  const leave = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setIsReached(false), HIDE_DELAY_MS)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  // A file that is dragged sends no pointer events, so the end of the drag stands in for leaving.
  useEffect(() => {
    if (!autoHides) return
    const end = () => setIsReached(false)
    document.addEventListener('dragend', end)
    document.addEventListener('drop', end)
    return () => {
      document.removeEventListener('dragend', end)
      document.removeEventListener('drop', end)
    }
  }, [autoHides])

  return (
    <motion.div
      animate={{ y: isReady ? 0 : '110%' }}
      // The window stage escapes a positive z-index into this stacking context, so the launcher
      // needs an explicit one to stay over the windows.
      className={
        autoHides
          ? 'pointer-events-none absolute inset-x-0 bottom-0 z-[var(--z-layer-dock)]'
          : 'pointer-events-none relative z-[var(--z-layer-dock)] w-full min-w-0'
      }
      data-dock-hidden={isShown ? undefined : ''}
      initial={risesAtOnce ? { y: '110%' } : false}
      onBlur={() => setIsFocused(false)}
      onDragEnter={reach}
      onFocus={(event: FocusEvent) => setIsFocused(event.target.matches(':focus-visible'))}
      onPointerEnter={reach}
      onPointerLeave={leave}
      transition={{
        delay: risesAtOnce ? 0 : 0.15,
        duration: prefersReducedMotion ? 0 : 0.4,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <motion.div
        animate={{ y: isShown ? 0 : '110%' }}
        initial={false}
        transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.32, 0.72, 0, 1] }}
      >
        {children}
      </motion.div>
      {/* The edge of the screen, which brings the launcher back. */}
      {autoHides && (
        <div
          className={cn(
            'pointer-events-auto absolute inset-x-0 bottom-0',
            // Up to the launcher while it is out, so that there is no gap to fall into on the way.
            isShown ? 'h-1.5' : 'h-1'
          )}
          data-slot="os-launcher-edge"
        />
      )}
    </motion.div>
  )
}
