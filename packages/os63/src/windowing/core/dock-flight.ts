import { getAppLaunchOrigin, getElementLaunchOrigin } from './launch-origin'
import type { LaunchOriginRect, Window } from './types'

const find = (attribute: string, value?: string) =>
  document.querySelector(value ? `[${attribute}="${CSS.escape(value)}"]` : `[${attribute}]`)

/**
 * Where the next minimized window goes: the end of the row of them. The Dock is centred and grows by
 * the new place, half to each side, so this stays the middle of that place while it opens.
 */
const getMinimizedTail = () => {
  const tail = getElementLaunchOrigin(find('data-minimized-windows-end'), 'dock')
  // The mark has no width: a place is as wide as it is high.
  return tail && { ...tail, width: tail.height, x: tail.x - tail.height / 2 }
}

/** Whether minimized windows get places of their own, which show a picture of them. */
export const hasMinimizedWindowPlaces = () =>
  typeof document !== 'undefined' && find('data-minimized-windows-end') !== null

/** Where a window goes to when it is minimized, or undefined where there is no Dock. */
export const getMinimizeTarget = ({ appId }: Window): LaunchOriginRect | undefined =>
  hasMinimizedWindowPlaces() ? getMinimizedTail() : getAppLaunchOrigin(appId, ['dock'])

/** Where a minimized window comes back from. */
export const getRestoreOrigin = ({ appId, id }: Window): LaunchOriginRect | undefined =>
  typeof document === 'undefined'
    ? undefined
    : (getElementLaunchOrigin(find('data-minimized-window-id', id), 'dock') ??
      getAppLaunchOrigin(appId, ['dock']))

export interface DockFlight {
  scale: number
  transformOrigin: string
}

/** The scale and its origin that put a window over its place in the Dock. */
export function getDockFlight({ launchOrigin, position, size }: Window): DockFlight | null {
  if (launchOrigin?.source !== 'dock' || launchOrigin.width === 0) return null
  // A window is placed in the stage, and the Dock on the page.
  const stage = document
    .querySelector('[data-slot="desktop-window-stage"]')
    ?.getBoundingClientRect() ?? { x: 0, y: 0 }
  const scale = Math.min(launchOrigin.width / size.width, launchOrigin.height / size.height, 0.95)
  const along = (target: number, start: number, length: number) =>
    (target - start - (length / 2) * scale) / (1 - scale)
  const x = along(launchOrigin.x + launchOrigin.width / 2, stage.x + position.x, size.width)
  const y = along(launchOrigin.y + launchOrigin.height / 2, stage.y + position.y, size.height)
  return { scale, transformOrigin: `${x}px ${y}px` }
}
