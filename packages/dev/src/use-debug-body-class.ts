import { useEffect } from 'react'

const DEBUG_CLASS = 'debug-mode'

/**
 * Syncs `body.debug-mode` for `@atom63/styles/utils/debug` outline styles.
 */
export function useDebugBodyClass(enabled: boolean) {
  useEffect(() => {
    document.body.classList.toggle(DEBUG_CLASS, enabled)
    return () => {
      document.body.classList.remove(DEBUG_CLASS)
    }
  }, [enabled])
}
