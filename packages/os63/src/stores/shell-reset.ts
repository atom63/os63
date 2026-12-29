import { clearWindowStates } from '../windowing/components/window/stores/window-manager-persistence'
import {
  clearPinnedAppIds,
  clearRecents,
} from '../windowing/components/window/stores/window-manager-recents'
import { clearWindowSession } from '../windowing/components/window/stores/window-session-persistence'
import { clearDesktopItemsStorage } from './desktop-items-defaults'
import { clearDockSettings } from './dock-store'
import { clearTaskbarSettings } from './taskbar-store'

/**
 * Clears only OS63-owned shell persistence.
 *
 * This intentionally avoids `localStorage.clear()` so host apps keep their own
 * auth, personalization, analytics, and content caches.
 */
export function clearOs63ShellStorage(): void {
  clearDesktopItemsStorage()
  clearWindowStates()
  clearWindowSession()
  clearRecents()
  clearPinnedAppIds()
  clearDockSettings()
  clearTaskbarSettings()
}
