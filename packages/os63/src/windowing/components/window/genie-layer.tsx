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

/**
 * It starts with a few broad strips, which is enough while it hardly bends, and cuts one of them finer in
 * each frame. All at once would hold up the first frame, as each strip holds a copy of a part of the window.
 */
const BROAD_STRIPS = 8
const CUTS = 5
/** Room around the window for its shadow, which bends with it. */
const MARGIN = 64
/** Each strip reaches under the next, or a gap would show where they are small. */
const OVERLAP = 16
/** A strip with less of the window than this is only shadow to the eye. */
const SHADOW_EDGE = 8
/** How long the last frame stays over what takes over, which may still have pictures to draw. */
const HANDOVER_MS = 120

interface Strip {
  element: HTMLElement
  height: number
  top: number
}

/** Cuts a stretch of the window into strips of one height, and puts them where `add` says. */
function buildStrips(
  source: WindowSnapshot,
  from: GenieRect,
  stretch: { height: number; top: number },
  count: number,
  add: (elements: HTMLElement[]) => void
): Strip[] {
  const strips: Strip[] = []
  const restores: (() => void)[] = []
  const width = from.width + MARGIN * 2
  const height = stretch.height / count
  for (let index = 0; index < count; index++) {
    const top = stretch.top + index * height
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
    restores.push(copy.restoreScroll)
    strips.push({ element, height, top })
  }
  add(strips.map(({ element }) => element))
  // Only what is on the page can be scrolled.
  for (const restore of restores) restore()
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
    // The shadow under the window would hang out of the Dock. A strip with more than an edge of the window stays.
    if (from.height - top < SHADOW_EDGE) element.style.opacity = `${Math.max(0, 1 - time * 4)}`
  }
}

function Flight({ flight, windowId }: { flight: GenieFlight; windowId: string }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const isToDock = flight.towards === 'dock'
  const time = useMotionValue(isToDock ? 0 : 1)
  // Turning around goes on with the same strips.
  const [firstFlight] = useState(flight)
  const { from, to } = firstFlight
  const duration = getGenieDuration(flight)
  const end = useGenie(state => state.end)
  const land = useGenie(state => state.land)

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return
    const { source } = firstFlight
    const whole = { height: from.height + MARGIN * 2, top: -MARGIN }
    const broad = buildStrips(source, from, whole, BROAD_STRIPS, all => host.append(...all))
    const fine: Strip[] = []
    let picture = to
    const update = (value: number) => {
      picture = findPicture(windowId, from) ?? picture
      draw([...broad, ...fine], from, picture, value)
    }
    update(time.get())
    const stop = time.on('change', value => {
      // The lowest first, which is where it bends first.
      const next = broad.pop()
      if (next) {
        fine.push(...buildStrips(source, from, next, CUTS, all => next.element.replaceWith(...all)))
      }
      update(value)
    })
    return () => {
      stop()
      host.replaceChildren()
    }
  }, [firstFlight, from, time, to, windowId])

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
