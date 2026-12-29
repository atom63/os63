import { useAppShortcuts } from '@atom63/ui-react/desktop'
import { useEffect, useRef } from 'react'
import { useWindowAlerts } from './stores/window-alert-store'
import { useWindowManager } from './stores/window-manager'
import type { WindowMenus } from '../../../core/types'
import { useFocusedWindowId, useFocusedWindowMenus } from './stores/window-manager-selectors'

const NO_MENUS: WindowMenus = []

/**
 * Answers the shortcuts of the window in front. Rendered inside the desktop's `UIProvider`, whose
 * system decides the keys, and before the desktop's own handlers, which leave a key it took alone.
 *
 * A key a menu command took goes no further: an app can hold a package with its own page-wide
 * listener, such as the resume viewport's zoom keys, that would answer the same key again. The two
 * effects sit on either side of `useAppShortcuts`, so their listeners run just before and after it.
 */
export function FocusedWindowShortcuts({
  desktopMenus = NO_MENUS,
  enabled = true,
}: {
  /** The commands that answer while no window is in front. */
  desktopMenus?: WindowMenus
  enabled?: boolean
}) {
  const windowMenus = useFocusedWindowMenus()
  const focusedId = useFocusedWindowId()
  const menus = focusedId === null ? desktopMenus : windowMenus
  // Undo or Delete must not change files behind the question about them.
  const isHeld = useWindowAlerts(state => focusedId !== null && state.windowIds.includes(focusedId))
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const wasTaken = useRef(false)

  useEffect(() => {
    const note = (event: KeyboardEvent) => {
      wasTaken.current = event.defaultPrevented
    }
    window.addEventListener('keydown', note)
    return () => window.removeEventListener('keydown', note)
  }, [])

  useAppShortcuts(menus, { enabled: enabled && !isOverviewOpen && !isHeld })

  useEffect(() => {
    const stop = (event: KeyboardEvent) => {
      if (event.defaultPrevented && !wasTaken.current) event.stopImmediatePropagation()
    }
    window.addEventListener('keydown', stop)
    return () => window.removeEventListener('keydown', stop)
  }, [])

  return null
}
