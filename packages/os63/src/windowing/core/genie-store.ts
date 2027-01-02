import { create } from 'zustand'
import { useDockSettings } from '../../stores/dock-store'
import { canPour, type GenieRect } from './genie-geometry'
import type { LaunchOriginRect, Window } from './types'
import { getWindowSnapshot, type WindowSnapshot } from './window-snapshot'
import { WINDOW_TRANSITION } from './window-transitions'

export interface GenieFlight {
  /** How much of the way is ahead of it, which is less once it has turned around. */
  distance: number
  /** The window in its place, on the page. */
  from: GenieRect
  isSlow: boolean
  startedAt: number
  /** It has arrived, and the real thing under it takes over. */
  hasLanded: boolean
  /** The picture in the Dock, on the page. */
  to: GenieRect
  towards: 'dock' | 'window'
  /** The copy of the window that is poured. */
  source: WindowSnapshot
}

interface GenieState {
  end: (windowId: string) => void
  flights: ReadonlyMap<string, GenieFlight>
  land: (windowId: string) => void
}

const change = (
  flights: ReadonlyMap<string, GenieFlight>,
  windowId: string,
  flight: GenieFlight | null
) => {
  const next = new Map(flights)
  if (flight) next.set(windowId, flight)
  else next.delete(windowId)
  return next
}

/** The windows on their way into the Dock or out of it. */
export const useGenie = create<GenieState>()(set => ({
  end: windowId => set(({ flights }) => ({ flights: change(flights, windowId, null) })),
  flights: new Map(),
  land: windowId =>
    set(({ flights }) => {
      const flight = flights.get(windowId)
      return flight ? { flights: change(flights, windowId, { ...flight, hasLanded: true }) } : {}
    }),
}))

/** Shift was down at the last press, which shows the way in slow motion. A Mac has done so since 2001. */
let isShiftDown = false

export function watchShift(): () => void {
  const read = (event: KeyboardEvent | PointerEvent) => {
    isShiftDown = event.shiftKey
  }
  const events = ['keydown', 'keyup', 'pointerdown', 'pointerup'] as const
  for (const event of events) document.addEventListener(event, read, true)
  return () => {
    for (const event of events) document.removeEventListener(event, read, true)
  }
}

/** How much of its place the picture of a window takes, like the art of an app icon. */
export const MINIMIZED_PICTURE_FILL = 0.92

/** Where the picture of a window lies in a place of the Dock. */
export const fitPicture = (place: GenieRect, { height, width }: GenieRect): GenieRect => {
  const scale =
    (Math.min(place.width, place.height) * MINIMIZED_PICTURE_FILL) / Math.max(width, height)
  return {
    height: height * scale,
    width: width * scale,
    x: place.x + (place.width - width * scale) / 2,
    y: place.y + (place.height - height * scale) / 2,
  }
}

const getStagePlace = ({ position, size }: Window): GenieRect => {
  const stage = document
    .querySelector('[data-slot="desktop-window-stage"]')
    ?.getBoundingClientRect() ?? { x: 0, y: 0 }
  return { ...size, x: stage.x + position.x, y: stage.y + position.y }
}

/** How long the whole way takes, in seconds. */
export const getGenieDuration = ({ isSlow }: GenieFlight) =>
  WINDOW_TRANSITION.genie.duration * (isSlow ? WINDOW_TRANSITION.genie.slowMotion : 1)

/** How long it still has to go from its start or its last turn, in seconds. */
export const getFlightTime = (flight: GenieFlight) => getGenieDuration(flight) * flight.distance

/** Starts the way of a window, or turns it around. Without one, the window shrinks as before. */
export function startGenie(
  window: Window,
  place: LaunchOriginRect | undefined,
  towards: GenieFlight['towards']
): void {
  const { flights } = useGenie.getState()
  const current = flights.get(window.id)
  const now = performance.now()
  if (current) {
    if (current.towards === towards) return
    const travelled = (now - current.startedAt) / 1000 / getGenieDuration(current)
    const distance = 1 - Math.max(0, current.distance - travelled)
    useGenie.setState({
      flights: change(flights, window.id, {
        ...current,
        distance,
        hasLanded: false,
        startedAt: now,
        towards,
      }),
    })
    return
  }
  if (place?.source !== 'dock' || useDockSettings.getState().minimizeEffect !== 'genie') return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (document.querySelector('[data-window-phone]')) return
  const source = getWindowSnapshot(window.id)
  if (!source) return
  const from = getStagePlace(window)
  const to = fitPicture(place, from)
  if (!canPour(from, to)) return
  useGenie.setState({
    flights: change(flights, window.id, {
      distance: 1,
      from,
      hasLanded: false,
      isSlow: isShiftDown,
      source,
      startedAt: now,
      to,
      towards,
    }),
  })
}
