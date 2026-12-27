import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import type { WindowState } from '../../../../windowing/core/types'

export type DockRunningAppClickAction = 'focus' | 'launch' | 'minimize' | 'restore'

interface GetDockRunningAppClickActionOptions {
  clickRunningApp: OsLauncherBehavior['clickRunningApp']
  isFocused: boolean
  state?: WindowState
}

export function getDockRunningAppClickAction({
  clickRunningApp,
  isFocused,
  state,
}: GetDockRunningAppClickActionOptions): DockRunningAppClickAction {
  if (!state) {
    return 'launch'
  }

  if (state === 'minimized') {
    return 'restore'
  }

  if (clickRunningApp === 'focus-or-minimize' && isFocused) {
    return 'minimize'
  }

  return 'focus'
}
