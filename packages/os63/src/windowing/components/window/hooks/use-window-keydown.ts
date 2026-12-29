import { useEffect } from 'react'
import { useShellSession } from '../../../../stores/shell-session-store'
import { useWindowAlerts } from '../stores/window-alert-store'
import { useWindowSurface } from '../window-chrome'
import { useWindowPerformance } from '../window-performance-context'
import { isTextInput } from './use-window-keyboard'

/** A slider is an input too, but it takes no text, so app shortcuts still work after moving one. */
function isTyping(element: Element | null): boolean {
  if (element instanceof HTMLInputElement && element.type === 'range') return false
  return isTextInput(element)
}

/** An open menu and a menu bar answer their own keys: Enter picks, Escape closes, arrows move. */
function isInMenu(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[role="menu"], [role="menubar"]') !== null
}

/**
 * Whether the keyboard belongs to the window: it is in front, the screen is not locked, and the window
 * does not wait for the answer to a question.
 *
 * Another window can come to the front while an element of this one still has the DOM focus, so an
 * element that answers keys of its own checks this first.
 */
export function useWindowHasKeyboard(): boolean {
  const { isFocused } = useWindowPerformance()
  // The key that opens the lock screen is not for the window behind it.
  const isLocked = useShellSession(state => state.phase === 'locked')
  const { windowId } = useWindowSurface()
  const isHeld = useWindowAlerts(state => windowId !== null && state.windowIds.includes(windowId))
  return isFocused && !isLocked && !isHeld
}

/**
 * Keyboard shortcuts of the app inside a window.
 *
 * The handler runs only while that window is the focused one and the key is not
 * for a text field or a menu, so an app in the background never takes a key meant
 * for the window in front. Apps use this instead of their own `keydown`
 * listener on `window`, which hears every key on the desktop.
 */
export function useWindowKeydown(handler: (event: KeyboardEvent) => void) {
  const hasKeyboard = useWindowHasKeyboard()

  useEffect(() => {
    if (!hasKeyboard) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTyping(document.activeElement)) return
      if (isInMenu(event.target)) return
      handler(event)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handler, hasKeyboard])
}
