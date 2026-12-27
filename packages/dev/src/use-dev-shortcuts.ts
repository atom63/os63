import { useEffect } from 'react'

export type DevShortcutKey = 'D' | 'L' | 'X'

export type UseDevShortcutsOptions = {
  enabled?: boolean
  onToggleDebug?: () => void
  onToggleSpacing?: () => void
  onToggleTheme?: () => void
  shortcuts?: Partial<Record<'debug' | 'spacing' | 'theme', DevShortcutKey>>
}

const DEFAULT_SHORTCUTS = {
  debug: 'D',
  spacing: 'X',
  theme: 'L',
} as const

/**
 * Global dev shortcuts (Ctrl/Cmd + Shift + key).
 * Wire app-specific state in the callbacks — no storage inside this hook.
 */
export function useDevShortcuts({
  enabled = true,
  onToggleDebug,
  onToggleSpacing,
  onToggleTheme,
  shortcuts = DEFAULT_SHORTCUTS,
}: UseDevShortcutsOptions) {
  const debugKey = shortcuts.debug ?? DEFAULT_SHORTCUTS.debug
  const spacingKey = shortcuts.spacing ?? DEFAULT_SHORTCUTS.spacing
  const themeKey = shortcuts.theme ?? DEFAULT_SHORTCUTS.theme

  useEffect(() => {
    if (!enabled) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) {
        return
      }

      switch (event.key.toUpperCase()) {
        case debugKey: {
          if (!onToggleDebug) {
            return
          }
          event.preventDefault()
          onToggleDebug()
          break
        }
        case spacingKey: {
          if (!onToggleSpacing) {
            return
          }
          event.preventDefault()
          onToggleSpacing()
          break
        }
        case themeKey: {
          if (!onToggleTheme) {
            return
          }
          event.preventDefault()
          onToggleTheme()
          break
        }
        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enabled, onToggleDebug, onToggleSpacing, onToggleTheme, debugKey, spacingKey, themeKey])
}
