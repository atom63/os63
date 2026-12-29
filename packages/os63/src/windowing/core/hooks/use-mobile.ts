import { useSyncExternalStore } from 'react'
import { isMobileViewport, PHONE_QUERY } from '../constants/layout'

const subscribe = (onChange: () => void) => {
  const query = globalThis.window.matchMedia(PHONE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Whether apps fill the screen, as on a phone, instead of standing in windows. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, isMobileViewport, () => false)
}
