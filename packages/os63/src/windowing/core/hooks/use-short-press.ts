import { type MouseEvent, type PointerEvent, useRef } from 'react'

/** A finger that rests longer than this opens a menu instead. */
const LONG_PRESS_MS = 450

/** A press that ends at once, with no key held. The click that ends a longer one does nothing. */
export function useShortPress(onPress: () => void) {
  const startedAt = useRef<number | null>(null)
  return {
    onClick: (event: MouseEvent) => {
      // Assistive technology clicks without a press.
      const isHeld = event.timeStamp - (startedAt.current ?? event.timeStamp) > LONG_PRESS_MS
      startedAt.current = null
      if (isHeld || event.shiftKey || event.metaKey || event.ctrlKey) return
      onPress()
    },
    onPointerDown: (event: PointerEvent) => {
      startedAt.current = event.timeStamp
    },
  }
}
