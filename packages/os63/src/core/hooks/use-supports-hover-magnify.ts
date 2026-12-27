import * as React from 'react'

const HOVER_MAGNIFY_QUERY = '(hover: hover) and (pointer: fine)'

function getSupportsHoverMagnify() {
  if (typeof window === 'undefined') {
    return false
  }

  return window.matchMedia(HOVER_MAGNIFY_QUERY).matches
}

/** True when the primary input can hover precisely (mouse/trackpad), not touch. */
export function useSupportsHoverMagnify() {
  const [supportsHoverMagnify, setSupportsHoverMagnify] = React.useState(getSupportsHoverMagnify)

  React.useEffect(() => {
    const mediaQueryList = window.matchMedia(HOVER_MAGNIFY_QUERY)
    const onChange = () => {
      setSupportsHoverMagnify(mediaQueryList.matches)
    }
    mediaQueryList.addEventListener('change', onChange)
    setSupportsHoverMagnify(mediaQueryList.matches)
    return () => mediaQueryList.removeEventListener('change', onChange)
  }, [])

  return supportsHoverMagnify
}
