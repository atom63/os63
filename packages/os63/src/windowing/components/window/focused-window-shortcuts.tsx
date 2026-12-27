import { useAppShortcuts } from '@atom63/ui-react/desktop'
import { useEffect, useRef } from 'react'
import { useWindowManager } from './stores/window-manager'
import { useFocusedWindowMenus } from './stores/window-manager-selectors'

/**
 * Answers the shortcuts of the window in front. Rendered inside the desktop's `UIProvider`, whose
 * system decides the keys, and before the desktop's own handlers, which leave a key it took alone.
 *
 * A key a menu command took goes no further: an app can hold a package with its own page-wide
 * listener, such as the resume viewport's zoom keys, that would answer the same key again. The two
 * effects sit on either side of `useAppShortcuts`, so their listeners run just before and after it.
 */
export function FocusedWindowShortcuts({ enabled = true }: { enabled?: boolean }) {
  const menus = useFocusedWindowMenus()
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const wasTaken = useRef(false)

  useEffect(() => {
    const note = (event: KeyboardEvent) => {
      wasTaken.current = event.defaultPrevented
    }
    window.addEventListener('keydown', note)
    return () => window.removeEventListener('keydown', note)
  }, [])

  useAppShortcuts(menus, { enabled: enabled && !isOverviewOpen })

  useEffect(() => {
    const stop = (event: KeyboardEvent) => {
      if (event.defaultPrevented && !wasTaken.current) event.stopImmediatePropagation()
    }
    window.addEventListener('keydown', stop)
    return () => window.removeEventListener('keydown', stop)
  }, [])

  return null
}
