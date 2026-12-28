import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { useMemo } from 'react'
import { createOs63PersonalizationController } from './appearance-adapter'

/** The store as the design system's own controls read and set it. */
export function usePersonalizationController() {
  const { theme, setTheme } = useTheme()
  const store = usePersonalizationStore()
  return useMemo(
    () => createOs63PersonalizationController({ store, mode: theme, setMode: setTheme }),
    [setTheme, store, theme]
  )
}
