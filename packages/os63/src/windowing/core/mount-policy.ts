import type { Window } from './types'

export type WindowMountMode = 'desktop' | 'overview'

export function shouldMountWindow(window: Window, mode: WindowMountMode = 'desktop'): boolean {
  if (mode === 'overview') {
    return window.state !== 'minimized'
  }

  if (window.mountPolicy === 'preserve-minimized') {
    return true
  }

  return window.state !== 'minimized'
}
