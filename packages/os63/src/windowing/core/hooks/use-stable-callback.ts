import { useCallback, useRef } from 'react'

/**
 * Returns a stable callback reference that always calls the latest function.
 * Useful for reducing effect dependency arrays while ensuring callbacks
 * always use current values.
 *
 * @example
 * const stableOnMove = useStableCallback(onMove)
 * // stableOnMove never changes, but always calls the latest onMove
 */
export function useStableCallback<T extends (...args: Parameters<T>) => ReturnType<T>>(
  callback: T
): T {
  const callbackRef = useRef<T>(callback)

  // Update the ref on every render (no deps = always current)
  callbackRef.current = callback

  // Return a stable wrapper that calls the ref
  // Generic callback wrapper
  return useCallback((...args: Parameters<T>) => callbackRef.current(...args), []) as any
}
