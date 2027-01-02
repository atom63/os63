import { animate, useMotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  fitPicture,
  type GenieFlight,
  getGenieDuration,
  useGenie,
  watchShift,
} from '../../core/genie-store'
import { type GenieRect, getGenieRow, getStripMatrix } from '../../core/genie-geometry'
import { copyBand, type WindowSnapshot } from '../../core/window-snapshot'

/** More of them make a smoother neck, and each one holds a copy of the window. */
const STRIPS = 40
/** Room around the window for its shadow, which bends with it. */
const MARGIN = 64
/** Each strip reaches under the next, or a gap would show where they are small. */
const OVERLAP = 16
/** How long the last frame stays over what takes over, which may still have pictures to draw. */
const HANDOVER_MS = 120

interface Strip {
  element: HTMLElement
  height: number
  top: number
}

function buildStrips(host: HTMLElement, from: GenieRect, source: WindowSnapshot): Strip[] {
  const strips: Strip[] = []
  const width = from.width + MARGIN * 2
  const height = (from.height + MARGIN * 2) / STRIPS
  for (let index = 0; index < STRIPS; index++) {
    const top = index * height - MARGIN
    const element = document.createElement('div')
    element.className = 'absolute top-0 left-0 origin-top-left overflow-hidden contain-strict'
    element.style.cssText = `width:${width}px;height:${height + OVERLAP}px;will-change:transform`
    const copy = copyBand(source, top, top + height + OVERLAP)
    const place = document.createElement('div')
    place.className = 'absolute'
    place.style.cssText = `left:${MARGIN}px;top:${-top}px;width:${from.width}px;height:${from.height}px`
    place.append(copy.element)
    const shape = document.createElement('div')
    shape.className = 'absolute inset-0'
    // Only the window reaches under. Its shadow would show twice there, beside it, above it and below it.
    const inner = width - MARGIN
    const bottom =
      top + height < 0 ? height : Math.min(height + OVERLAP, Math.max(height, from.height - top))
    shape.style.clipPath = `polygon(0 0,100% 0,100% ${height}px,${inner}px ${height}px,${inner}px ${bottom}px,${MARGIN}px ${bottom}px,${MARGIN}px ${height}px,0 ${height}px)`
    shape.append(place)
    element.append(shape)
    host.append(element)
    copy.restoreScroll()
    strips.push({ element, height, top })
  }
  return strips
}

/** The place in the Dock moves as it opens and as the pointer passes, so it is asked for each frame. */
const findPicture = (windowId: string, from: GenieRect): GenieRect | null => {
  const place = document.querySelector(`[data-minimized-window-id="${CSS.escape(windowId)}"]`)
  return place && fitPicture(place.getBoundingClientRect(), from)
}

function draw(strips: readonly Strip[], from: GenieRect, to: GenieRect, time: number): void {
  const widen = MARGIN / from.width
  const getRow = (y: number) => {
    const row = getGenieRow(from, to, time, y / from.height)
    const extra = (row.end - row.start) * widen
    return { end: row.end + extra, start: row.start - extra, y: row.y }
  }
  const width = from.width + MARGIN * 2
  for (const { element, height, top } of strips) {
    element.style.transform = getStripMatrix({ height, width }, getRow(top), getRow(top + height))
    // The shadow under the window would hang out of the Dock.
    if (top + height / 2 > from.height) element.style.opacity = `${Math.max(0, 1 - time * 4)}`
  }
}

function Flight({ flight, windowId }: { flight: GenieFlight; windowId: string }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const isToDock = flight.towards === 'dock'
  const time = useMotionValue(isToDock ? 0 : 1)
  // Turning around goes on with the same strips.
  const [{ from, to, ...firstFlight }] = useState(flight)
  const duration = getGenieDuration(flight)
  const end = useGenie(state => state.end)
  const land = useGenie(state => state.land)

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    const strips = buildStrips(host, from, firstFlight.source)
    let picture = to
    const update = (value: number) => {
      picture = findPicture(windowId, from) ?? picture
      draw(strips, from, picture, value)
    }
    update(time.get())
    const stop = time.on('change', update)
    return () => {
      stop()
      host.replaceChildren()
    }
  }, [firstFlight.source, from, time, to, windowId])

  useEffect(() => {
    const target = isToDock ? 1 : 0
    let handover: ReturnType<typeof setTimeout> | undefined
    const controls = animate(time, target, {
      duration: duration * Math.abs(target - time.get()),
      ease: 'linear',
      onComplete: () => {
        land(windowId)
        handover = setTimeout(() => end(windowId), HANDOVER_MS)
      },
    })
    return () => {
      controls.stop()
      clearTimeout(handover)
    }
  }, [duration, end, isToDock, land, time, windowId])

  return (
    <div
      className="absolute inset-0"
      ref={hostRef}
      // eslint-disable-next-line atom63/no-inline-style -- where the window stands. It brings its own shadow, and two would flash
      style={{
        clipPath:
          flight.hasLanded && !isToDock
            ? `xywh(${from.x}px ${from.y}px ${from.width}px ${from.height}px round var(--radius-lg))`
            : undefined,
      }}
    />
  )
}

/** Draws windows that are poured into the Dock and out of it, over everything else. */
export function GenieLayer() {
  const flights = useGenie(state => state.flights)
  useEffect(watchShift, [])
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[calc(var(--z-layer-dock)+1)] overflow-clip"
      data-slot="genie"
      inert
    >
      {[...flights].map(([windowId, flight]) => (
        <Flight flight={flight} key={windowId} windowId={windowId} />
      ))}
    </div>
  )
}
