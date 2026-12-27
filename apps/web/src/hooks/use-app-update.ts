import { startUpdateChecks } from '@/utils/app-update'
import { selectIsDesktopReady, useShellSession } from '@atom63/os63'
import { useEffect } from 'react'

export function useAppUpdate() {
  const isDesktopReady = useShellSession(selectIsDesktopReady)

  useEffect(() => {
    if (import.meta.env.DEV || !isDesktopReady) return
    return startUpdateChecks()
  }, [isDesktopReady])
}
