import { useCallback } from 'react'

import { setDebugTool, useDebugTool } from './use-debug-tool'
import { useDevShortcuts } from './use-dev-shortcuts'

/**
 * Whether any tool that `DevTools` draws is on. It also toggles Spacing with Ctrl/Cmd+Shift+X. Call
 * it once at the app's root and load `DevTools` only while it is true, so a visitor who never opens
 * the debug page downloads none of the tools.
 */
export function useDevToolsOn(): boolean {
  const layout = useDebugTool('layout')
  const structure = useDebugTool('structure')
  const spacing = useDebugTool('spacing')
  const info = useDebugTool('info')
  const toggleSpacing = useCallback(() => setDebugTool('spacing', !spacing), [spacing])
  useDevShortcuts({ onToggleSpacing: toggleSpacing })

  return layout || structure || spacing || info
}
