import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  getNextOverviewWindowId,
  getOverviewTransform,
  layoutWindowOverview,
  type OverviewWindow,
} from './window-overview-layout'

const STAGE = { height: 800, width: 1280 }
const SPACING = { gap: 32, labelHeight: 32, labelSide: 'bottom', padding: 40 } as const

const win = (id: string, x: number, y: number, width = 600, height = 400): OverviewWindow => ({
  id,
  position: { x, y },
  size: { height, width },
})

const anyWindows = fc
  .array(
    fc.record({
      height: fc.integer({ max: 900, min: 120 }),
      width: fc.integer({ max: 1600, min: 200 }),
      x: fc.integer({ max: 1200, min: -200 }),
      y: fc.integer({ max: 800, min: 0 }),
    }),
    { maxLength: 14, minLength: 1 }
  )
  .map(list => list.map((w, i) => win(`w${i}`, w.x, w.y, w.width, w.height)))

describe('layoutWindowOverview', () => {
  it('places every window on the stage, none over another, at one scale', () => {
    fc.assert(
      fc.property(anyWindows, windows => {
        const places = [...layoutWindowOverview(windows, STAGE, SPACING).values()]
        expect(places).toHaveLength(windows.length)
        expect(new Set(places.map(place => place.scale)).size).toBe(1)
        expect(places[0]?.scale).toBeLessThan(1)
        places.forEach((a, index) => {
          expect(a.x).toBeGreaterThanOrEqual(0)
          expect(a.y).toBeGreaterThanOrEqual(0)
          expect(a.x + a.width).toBeLessThanOrEqual(STAGE.width)
          expect(a.y + a.height + SPACING.labelHeight).toBeLessThanOrEqual(STAGE.height)
          for (const b of places.slice(index + 1)) {
            const isApart =
              a.x + a.width <= b.x + 0.01 ||
              b.x + b.width <= a.x + 0.01 ||
              a.y + a.height <= b.y + 0.01 ||
              b.y + b.height <= a.y + 0.01
            expect(isApart).toBe(true)
          }
        })
      })
    )
  })

  it('keeps each window on the side of the desktop it was on', () => {
    const places = layoutWindowOverview(
      [win('right', 640, 20), win('left', 10, 30), win('below', 300, 500)],
      STAGE,
      SPACING
    )
    expect(places.get('left')?.x).toBeLessThan(places.get('right')?.x ?? 0)
    expect(places.get('below')?.y).toBeGreaterThan(places.get('left')?.y ?? Infinity)
  })

  it('has nothing to place without windows', () => {
    expect(layoutWindowOverview([], STAGE, SPACING).size).toBe(0)
  })
})

describe('getOverviewTransform', () => {
  it('brings the center of a window to the center of its place', () => {
    const place = { height: 200, scale: 0.5, width: 300, x: 100, y: 50 }
    expect(getOverviewTransform(win('a', 0, 0), place)).toEqual({ scale: 0.5, x: -50, y: -50 })
  })
})

describe('getNextOverviewWindowId', () => {
  const at = (x: number, y: number) => ({ height: 100, scale: 0.5, width: 100, x, y })
  const places = new Map([
    ['a', at(0, 0)],
    ['b', at(200, 0)],
    ['c', at(400, 0)],
    ['d', at(200, 200)],
  ])

  it('goes to the nearest window that way', () => {
    expect(getNextOverviewWindowId(places, 'a', 'ArrowRight')).toBe('b')
    expect(getNextOverviewWindowId(places, 'b', 'ArrowDown')).toBe('d')
    expect(getNextOverviewWindowId(places, 'd', 'ArrowUp')).toBe('b')
  })

  it('stays where there is none, and leaves other keys alone', () => {
    expect(getNextOverviewWindowId(places, 'a', 'ArrowLeft')).toBeUndefined()
    expect(getNextOverviewWindowId(places, 'a', 'Enter')).toBeUndefined()
  })
})
