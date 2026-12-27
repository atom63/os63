import { useCallback, useSyncExternalStore } from 'react'
import {
  getWindowConstraintAreaSnapshot,
  readWindowConstraintArea,
  subscribeWindowConstraintArea,
  type WindowConstraintArea,
} from '../window-constraint-area-store'

const SSR_FALLBACK = readWindowConstraintArea()

export function useWindowConstraintArea(): WindowConstraintArea {
  const subscribe = useCallback(
    (listener: () => void) => subscribeWindowConstraintArea(listener),
    []
  )
  const getSnapshot = useCallback(() => getWindowConstraintAreaSnapshot(), [])

  return useSyncExternalStore(subscribe, getSnapshot, () => SSR_FALLBACK)
}
