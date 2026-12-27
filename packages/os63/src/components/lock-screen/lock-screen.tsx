import { Avatar, AvatarFallback } from '@atom63/ui-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { useOs63 } from '../../provider'
import { useShellSession } from '../../stores/shell-session-store'
import { useClock } from './use-clock'

const EXIT_EASE = [0.32, 0.72, 0, 1] as const

export function LockScreen() {
  const phase = useShellSession(state => state.phase)
  const unlock = useShellSession(state => state.unlock)
  const finishUnlock = useShellSession(state => state.finishUnlock)
  const { time, date } = useClock()
  const { wallpaper } = useOs63()
  const isLocked = phase === 'locked'

  // Any key or click unlocks. Lock only renders after boot completes, so there
  // is no boot screen to guard against anymore.
  useEffect(() => {
    if (!isLocked) return
    window.addEventListener('keydown', unlock)
    window.addEventListener('pointerdown', unlock)
    return () => {
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('pointerdown', unlock)
    }
  }, [isLocked, unlock])

  return (
    <AnimatePresence onExitComplete={finishUnlock}>
      {isLocked && (
        <motion.div
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          className="fixed inset-0 z-[var(--z-layer-lock)] cursor-pointer"
          exit={{
            opacity: 0,
            filter: 'blur(12px)',
            transition: { duration: 0.6, ease: EXIT_EASE },
          }}
          initial={{ opacity: 1, filter: 'blur(0px)' }}
        >
          {/* Opaque black base — prevents flash */}
          <div className="bg-media-stage absolute inset-0" />
          {/* Wallpaper (if provided via Os63Provider) */}
          {wallpaper && <div className="absolute inset-0 z-0 overflow-hidden">{wallpaper}</div>}
          {/* Dark scrim for text readability */}
          <div className="bg-media-stage/40 absolute inset-0" />

          {/* Clock — centered like macOS */}
          <div className="relative z-10 flex h-full w-full flex-col items-center justify-between pt-[15vh] pb-16">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-2"
              exit={{
                opacity: 0,
                y: -20,
                transition: { duration: 0.35, ease: EXIT_EASE },
              }}
              initial={{ opacity: 0, y: 16 }}
              transition={{
                delay: 0.15,
                duration: 0.7,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <p className="text-on-media-foreground/70 text-shadow-on-media text-xl">{date}</p>
              <h1 className="text-on-media-foreground text-shadow-on-media-strong text-[clamp(5rem,12vw,10rem)] leading-none font-bold tracking-tight">
                {time}
              </h1>
            </motion.div>

            {/* Avatar + name — anchored to bottom like macOS */}
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-3"
              exit={{
                opacity: 0,
                y: 10,
                transition: { duration: 0.25, ease: EXIT_EASE },
              }}
              initial={{ opacity: 0, y: 12 }}
              transition={{
                delay: 0.3,
                duration: 0.7,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <Avatar className="ring-on-media-foreground/20 size-14 ring-2">
                <AvatarFallback className="bg-on-media-foreground/10 text-on-media-foreground text-xl">
                  G
                </AvatarFallback>
              </Avatar>
              <p className="text-on-media-foreground/70 text-sm font-medium">Guest</p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
