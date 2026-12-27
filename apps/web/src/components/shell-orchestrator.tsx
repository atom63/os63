import { getBuildInfo } from '@/lib/build-info'
import { clearNextBootMessage, getNextBootMessage } from '@/utils/boot-message'
import { useShellSession } from '@atom63/os63'
import { BootScreen } from '@atom63/os63/boot-screen'
import { Desktop } from '@atom63/os63/desktop'
import { LockScreen } from '@atom63/os63/lock-screen'
import { AnimatePresence } from 'motion/react'
import { useCallback } from 'react'

/**
 * Single source of truth for which shell surface is mounted, in what z-order.
 * Boot (z 1100) > Lock (z 1000) > Desktop. Phase-gated mounting guarantees lock
 * never paints behind boot, and desktop mounts behind lock so unlock reveals it.
 * See #160.
 */
export function ShellOrchestrator() {
  const phase = useShellSession(state => state.phase)
  const bootComplete = useShellSession(state => state.bootComplete)
  const { version, buildHash } = getBuildInfo()

  const isBooting = phase === 'booting'
  const showLock = phase === 'locked' || phase === 'unlocking'
  const showDesktop = phase !== 'booting'

  const handleBootComplete = useCallback(() => {
    clearNextBootMessage()
    bootComplete()
  }, [bootComplete])

  return (
    <>
      {showDesktop && <Desktop />}
      {showLock && <LockScreen />}
      <AnimatePresence>
        {isBooting && (
          <BootScreen
            buildHash={buildHash}
            message={getNextBootMessage()}
            onComplete={handleBootComplete}
            version={version}
          />
        )}
      </AnimatePresence>
    </>
  )
}
