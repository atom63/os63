import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useDockSettings } from '../../../stores/dock-store'
import {
  useLauncherAppIds,
  useMinimizedWindowIds,
  useWindowConstraintArea,
} from '../../../windowing'
import { DOCK_CONFIG } from './config'

/** The Apps button, the Trash, and room for the edges, the lines and one icon that grows. */
const EXTRA_ITEMS = 2
const EXTRA_WIDTH = 120

/** The edges of a phone's Dock, and the line before the Trash. */
const PHONE_EXTRA_WIDTH = 44

/** The size people chose, or a smaller one when the row would not fit on the screen. */
export function useDockItemSize(): number {
  const isMobile = useIsMobile()
  const chosen = useDockSettings(state => state.size)
  const hasPlaces = useDockSettings(state => !state.minimizesIntoAppIcon)
  const pinned = useLauncherAppIds('pinned').length
  const floating = useLauncherAppIds('floating').length
  const minimized = useMinimizedWindowIds().length
  const { width } = useWindowConstraintArea()

  // On a phone the usual row fits, and one with more apps in it scrolls.
  if (isMobile) {
    const fitting =
      Math.floor((width - PHONE_EXTRA_WIDTH) / (EXTRA_ITEMS + pinned)) - DOCK_CONFIG.gap
    return Math.min(DOCK_CONFIG.phoneItemSize, Math.max(40, fitting))
  }
  const count = EXTRA_ITEMS + pinned + floating + (hasPlaces ? minimized : 0)
  const fitting = Math.floor((width - EXTRA_WIDTH) / count) - DOCK_CONFIG.gap
  return width > 0 ? Math.max(16, Math.min(chosen, fitting)) : chosen
}
