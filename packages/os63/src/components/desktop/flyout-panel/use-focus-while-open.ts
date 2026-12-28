import { type RefObject, useCallback, useEffect, useRef } from 'react'

/**
 * Gives the keyboard to a panel while it is open, and back to where it was after. Call what it returns
 * when the panel opens something new, which should not lose the keyboard to the place before.
 */
export function useFocusWhileOpen(ref: RefObject<HTMLElement | null>) {
  const returnsFocus = useRef(true)
  useEffect(() => {
    const before = document.activeElement
    returnsFocus.current = true
    ref.current?.focus({ preventScroll: true })
    return () => {
      // The focus went with the panel. If it is somewhere else, the person moved it.
      const isLost = document.activeElement === document.body
      if (returnsFocus.current && isLost && before instanceof HTMLElement) {
        before.focus({ preventScroll: true })
      }
    }
  }, [ref])
  return useCallback(() => {
    returnsFocus.current = false
  }, [])
}
