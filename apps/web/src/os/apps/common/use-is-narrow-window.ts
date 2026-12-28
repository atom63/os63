import { type RefObject, useLayoutEffect, useState } from 'react'

/** Whether the window around an element is narrower than this, as the person resizes it. Null until it is known. */
export function useIsNarrowWindow(
  ref: RefObject<HTMLElement | null>,
  width: number
): boolean | null {
  const [isNarrow, setIsNarrow] = useState<boolean | null>(null)

  // Before the first paint, so the wide layout never flashes in a narrow window.
  useLayoutEffect(() => {
    const frame = ref.current?.closest<HTMLElement>('[data-window-frame]')
    if (!frame) return
    // The layout width: a window that is opening is scaled down on screen.
    const measure = () => setIsNarrow(frame.offsetWidth < width)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [ref, width])

  return isNarrow
}
