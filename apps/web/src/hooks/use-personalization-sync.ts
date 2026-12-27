import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { useEffect } from 'react'

/**
 * Re-applies the personalization tokens whenever the color mode changes.
 *
 * Color mode is owned by theme-context (it toggles the `.dark` class); the
 * personalization store only subscribes to its own axes, so a light↔dark toggle
 * would leave `[data-a63-mode]` + the auto-brand ramp (`--color-auto-*`) stale
 * until the next store change. Gating the effect on `[theme]` re-applies on mode
 * change only, not on every render.
 *
 * Must be called inside ThemeProvider.
 */
export function usePersonalizationSync(): void {
  const { theme } = useTheme()

  useEffect(() => {
    usePersonalizationStore.getState().applyNow()
  }, [theme])

  // While following the OS ('system'), the mode VALUE doesn't change on an OS
  // light↔dark flip — so also re-apply on the media-query change. The store's
  // rAF read of the `.dark` class runs after theme-context updates it.
  useEffect(() => {
    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => usePersonalizationStore.getState().applyNow()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])
}
