import * as React from 'react'
import { isMobileViewport, MOBILE_BREAKPOINT } from '../constants/layout'

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(isMobileViewport)

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(isMobileViewport())
    }
    mql.addEventListener('change', onChange)
    setIsMobile(isMobileViewport())
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return isMobile
}
