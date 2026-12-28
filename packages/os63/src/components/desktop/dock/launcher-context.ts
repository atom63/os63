import type { MotionValue } from 'motion/react'
import { createContext, useContext } from 'react'
import type { OsLauncherBehavior } from '../../../windowing/core/os-theme'

export interface Launcher {
  behavior: OsLauncherBehavior
  isMobile: boolean
  /** Icon size at rest, in px. */
  itemSize: number
  /** Icon size under the pointer. The same as `itemSize` where icons do not grow. */
  magnifiedSize: number
  /** Where the pointer is on the page, or infinity while it is elsewhere. */
  mouseX: MotionValue<number>
}

const LauncherContext = createContext<Launcher | null>(null)

export const LauncherProvider = LauncherContext.Provider

/** The Dock or taskbar that an item is in. */
export function useLauncher(): Launcher {
  const launcher = useContext(LauncherContext)
  if (!launcher) throw new Error('A launcher item must be inside a Dock or a taskbar')
  return launcher
}
