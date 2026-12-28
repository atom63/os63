import { type FocusEvent, type PointerEvent, useEffect, useRef } from 'react'
import { useWindowManager } from '../../windowing'

const IN_MENUS = '[role="menu"], [role="menubar"]'

interface Before {
  element: Element | null
  /** Whether a menu has had the focus since. Before that, the click is still on its way to open one. */
  hasOpened: boolean
  windowId: string | null
}

/**
 * A menu opened with the pointer leaves the focus on its name in the bar, where the keys belong to the
 * bar and the window in front looks ready but hears none. This gives the focus back to where it was.
 * Someone who came to the bar with the keyboard stays there.
 */
export function useFocusBack() {
  const beforeRef = useRef<Before | null>(null)

  useEffect(() => {
    const forget = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest(IN_MENUS)) return
      beforeRef.current = null
    }
    window.addEventListener('keydown', forget, { capture: true })
    return () => window.removeEventListener('keydown', forget, { capture: true })
  }, [])

  return {
    onFocus: ({ currentTarget, target }: FocusEvent<HTMLElement>) => {
      // The open menus are drawn elsewhere, but their events come through here.
      if (!currentTarget.contains(target)) {
        if (beforeRef.current) beforeRef.current.hasOpened = true
        return
      }
      requestAnimationFrame(() => {
        const before = beforeRef.current
        const isResting =
          document.activeElement === target && target.getAttribute('aria-expanded') !== 'true'
        if (!before?.hasOpened || !isResting) return
        beforeRef.current = null
        const isSameWindow = useWindowManager.getState().focusedWindowId === before.windowId
        if (isSameWindow && before.element instanceof HTMLElement && before.element.isConnected) {
          before.element.focus({ preventScroll: true })
        }
        if (document.activeElement === target) target.blur()
      })
    },
    onPointerDownCapture: ({ currentTarget, target }: PointerEvent<HTMLElement>) => {
      const active = document.activeElement
      if (!(target instanceof Node && currentTarget.contains(target))) return
      if (active?.closest(IN_MENUS)) return
      beforeRef.current = {
        element: active,
        hasOpened: false,
        windowId: useWindowManager.getState().focusedWindowId,
      }
    },
  }
}
