import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

const ignoreRefusal = () => {
  // The browser may say no, and then the page stays as it is.
}

/** The whole screen for the desktop, without the browser around it. */
export function useFullScreen() {
  const isFullScreen = useSyncExternalStore(subscribe, () => document.fullscreenElement !== null)
  const toggle = () => {
    const change = isFullScreen
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    change.catch(ignoreRefusal)
  }
  // An iPhone's browser has no full screen for a page.
  return { isFullScreen, isSupported: document.fullscreenEnabled === true, toggle }
}
