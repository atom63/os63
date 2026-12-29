import { usePinch } from '@use-gesture/react'
import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'

const MIN_ZOOM = 0.1
const MAX_ZOOM = 5
const ZOOM_STEP = 1.25
/** The most one turn of the wheel counts for, in pixels. */
const WHEEL_STEP = 20

interface Size {
  height: number
  width: number
}

interface Point {
  x: number
  y: number
}

interface Anchor {
  at: Point
  share: Point
}

const getShare = (point: Point, box: Point & Size): Point => ({
  x: (point.x - box.x) / box.width,
  y: (point.y - box.y) / box.height,
})

interface ZoomOptions {
  /** The scaled thing inside the viewport. */
  contentRef: RefObject<HTMLElement | null>
  /** All of it in the window, or its width with the rest to scroll to. */
  fit: 'all' | 'width'
  /** What is on show. Another file starts at the size that fits. */
  id: string
  /** Its size at 100%, or null until it is known. */
  size: Size | null
  viewportRef: RefObject<HTMLElement | null>
}

/** How large a file is drawn. It fits the window until the person zooms, and what they point at stays put. */
export function useZoom({ contentRef, fit, id, size, viewportRef }: ZoomOptions) {
  /** Null is the size that fits, whatever the window does. */
  const [chosen, setChosen] = useState<{ id: string; zoom: number | null }>({ id, zoom: null })
  if (chosen.id !== id) setChosen({ id, zoom: null })
  const zoom = chosen.id === id ? chosen.zoom : null
  const [viewport, setViewport] = useState<Size | null>(null)

  const hasSize = size !== null
  useLayoutEffect(() => {
    const element = viewportRef.current
    if (!element || !hasSize) return
    const measure = () => {
      const { clientHeight, clientWidth: width } = element
      // On a phone the Dock lies over the end of the view, which is padding.
      const height =
        clientHeight - (Number.parseFloat(getComputedStyle(element).paddingBottom) || 0)
      // A minimized window has no size, and keeps the one it had.
      if (clientHeight && width) setViewport({ height, width })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasSize, viewportRef])

  const fitted =
    size && viewport
      ? Math.min(
          viewport.width / size.width,
          fit === 'all' ? viewport.height / size.height : MAX_ZOOM
        )
      : 1
  const scale = zoom ?? fitted
  // A large picture in a small window, or the reverse, can fit outside the usual range.
  const smallest = Math.min(MIN_ZOOM, fitted)
  const largest = Math.max(MAX_ZOOM, fitted)

  // The point that stays where it is on screen, as a share of the content: what the person zoomed
  // around, or else the top of the view, for a window that changed its size.
  const anchor = useRef<Anchor | null>(null)
  const top = useRef<Anchor['share'] | null>(null)
  const zoomTo = (next: number | null, at?: Point) => {
    const target = next === null ? fitted : Math.min(largest, Math.max(smallest, next))
    const box = contentRef.current?.getBoundingClientRect()
    const frame = viewportRef.current?.getBoundingClientRect()
    if (target !== scale && box?.width && box.height && frame) {
      const point = at ?? { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 }
      anchor.current = { at: point, share: getShare(point, box) }
    }
    setChosen({ id, zoom: next === null ? null : target })
  }
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const content = contentRef.current
    if (!viewport || !content) return
    const frame = viewport.getBoundingClientRect()
    const box = content.getBoundingClientRect()
    const { at, share } = anchor.current ?? { at: frame, share: top.current }
    anchor.current = null
    if (share) {
      viewport.scrollBy(box.x + share.x * box.width - at.x, box.y + share.y * box.height - at.y)
    }
    const remember = () => {
      const place = content.getBoundingClientRect()
      if (place.width && place.height) {
        top.current = getShare(viewport.getBoundingClientRect(), place)
      }
    }
    remember()
    viewport.addEventListener('scroll', remember, { passive: true })
    return () => viewport.removeEventListener('scroll', remember)
  }, [contentRef, scale, viewportRef])
  // Another file starts at its top.
  useLayoutEffect(() => {
    top.current = null
    viewportRef.current?.scrollTo(0, 0)
  }, [id, viewportRef])

  // Two fingers on glass, or on a trackpad in Safari.
  usePinch(
    ({ offset: [next], origin: [x, y] }) => {
      zoomTo(next, { x, y })
    },
    {
      eventOptions: { passive: false },
      from: () => [scale, 0],
      pinchOnWheel: false,
      scaleBounds: { max: largest, min: smallest },
      target: viewportRef,
    }
  )

  // Ctrl with the wheel, which is also how a browser tells of two fingers on a trackpad.
  const handleWheel = useEffectEvent((event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) return
    event.preventDefault()
    // A notch of a wheel is a large step, and a trackpad sends many small ones.
    const step = Math.max(-WHEEL_STEP, Math.min(WHEEL_STEP, event.deltaY))
    zoomTo(scale * Math.exp(-step / 100), { x: event.clientX, y: event.clientY })
  })
  useEffect(() => {
    const viewport = viewportRef.current
    // A listener of React's cannot keep the page from zooming.
    viewport?.addEventListener('wheel', handleWheel, { passive: false })
    return () => viewport?.removeEventListener('wheel', handleWheel)
  }, [viewportRef])

  return {
    canZoomIn: hasSize && scale < largest,
    canZoomOut: hasSize && scale > smallest,
    isFit: zoom === null,
    /** Whether part of it is out of view to the side. */
    isWider: size !== null && viewport !== null && size.width * scale > viewport.width + 1,
    scale,
    showActualSize: () => zoomTo(1),
    showFit: () => zoomTo(null),
    /** Between the size that fits and the file's own, around the pointer. */
    toggleFit: (at: Point) => zoomTo(zoom === null && Math.abs(scale - 1) > 0.01 ? 1 : null, at),
    zoomIn: () => zoomTo(scale * ZOOM_STEP),
    zoomOut: () => zoomTo(scale / ZOOM_STEP),
  }
}
