import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { useDebugBodyClass, useDevShortcuts } from '@atom63/dev'

/**
 * Debug mode and dev keyboard shortcuts.
 *
 * - Ctrl/Cmd+Shift+D — toggle debug mode
 * - Ctrl/Cmd+Shift+L — toggle light/dark theme
 *
 * Must be called inside ThemeProvider.
 */
export function useDebugMode() {
  const debugMode = usePersonalizationStore(state => state.debugMode)
  const toggleDebugMode = usePersonalizationStore(state => state.toggleDebugMode)
  const { isDark, setTheme } = useTheme()

  useDebugBodyClass(debugMode)

  useDevShortcuts({
    onToggleDebug: toggleDebugMode,
    onToggleTheme: () => {
      setTheme(isDark ? 'light' : 'dark')
    },
  })

  return { isDebugMode: debugMode, toggleDebugMode }
}
