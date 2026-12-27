import { AppLogo } from '@atom63/brand'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

interface BootScreenProps {
  buildHash?: string
  className?: string
  message?: string | null
  onComplete?: () => void
  version?: string
}

/** How long the bar takes to fill. The shell has loaded by then, so this only lets it be seen. */
const FILL_MS = 400

/**
 * Apple-style boot screen
 * Shows during cold start and after reboot. The page's own HTML already shows the logo and the empty
 * bar in the same place (`apps/web/vite-plugins/boot-splash.ts`), so neither fades in here.
 */
export function BootScreen({
  buildHash,
  className,
  message,
  version,
  onComplete,
}: BootScreenProps) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const startTime = Date.now()

    let frame = 0
    const updateProgress = () => {
      const elapsed = Date.now() - startTime
      const rawProgress = Math.min(elapsed / FILL_MS, 1)

      // Ease out cubic for natural feel
      const easedProgress = 1 - (1 - rawProgress) ** 3
      setProgress(easedProgress * 100)

      if (rawProgress < 1) {
        frame = requestAnimationFrame(updateProgress)
      }
    }

    frame = requestAnimationFrame(updateProgress)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <motion.div
      className={`bg-background ${className || 'fixed inset-0 z-[var(--z-layer-boot)] flex items-center justify-center'}`}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        animate={{
          opacity: progress >= 100 ? 0 : 1,
          scale: progress >= 100 ? 0.99 : 1,
          filter: progress >= 100 ? 'blur(8px)' : 'blur(0px)',
        }}
        className="text-foreground flex flex-col items-center gap-8"
        onAnimationComplete={() => {
          if (progress >= 100) onComplete?.()
        }}
        initial={false}
        transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
      >
        <AppLogo height={64} variant="symbol" />

        <div className="h-1 w-48 overflow-hidden rounded-full bg-current/15">
          <div className="h-full rounded-full bg-current" style={{ width: `${progress}%` }} />
        </div>

        {/* Build info / boot message */}
        {(message || version || buildHash) && (
          <motion.div
            animate={{ opacity: 1 }}
            className="text-muted-foreground flex flex-col items-center gap-1 text-center font-mono text-xs"
            initial={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {message && <span>{message}</span>}
            {!message && (version || buildHash) && (
              <span>
                {version && buildHash
                  ? `v${version} (${buildHash.slice(0, 7)})`
                  : version
                    ? `v${version}`
                    : buildHash
                      ? `build ${buildHash.slice(0, 7)}`
                      : ''}
              </span>
            )}
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  )
}
