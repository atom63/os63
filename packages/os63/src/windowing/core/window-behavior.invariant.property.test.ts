import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { type WindowConstraintArea, WINDOWS_PADDING } from './constants/layout'
import { calculateResizeGeometry, type ResizeDirection } from './window-behavior'

// Implicit invariants of an edge or corner resize: whatever the pointer does,
// the window keeps its app's min and max size, stays inside the stage, and the
// edge opposite the one being dragged does not move.

const AREA = {
  width: 1440,
  height: 900,
  insets: {
    titleBarHeight: 40,
    dockHeight: 72,
    taskbarHeight: 0,
    safeAreaBottom: 0,
    topInset: 40,
    bottomInset: 72,
  },
} satisfies WindowConstraintArea

const DIRECTIONS: readonly ResizeDirection[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']
const MIN = { width: 320, height: 240 }
const MAX = { width: 620, height: 460 } // The tightest app limit in apps.metadata.ts

const resizeCase = fc
  .record({
    direction: fc.constantFrom(...DIRECTIONS),
    x: fc.integer({ min: WINDOWS_PADDING, max: 1000 }),
    y: fc.integer({ min: WINDOWS_PADDING, max: 600 }),
    width: fc.integer({ min: MIN.width, max: MAX.width }),
    height: fc.integer({ min: MIN.height, max: MAX.height }),
    dx: fc.integer({ min: -2000, max: 2000 }),
    dy: fc.integer({ min: -2000, max: 2000 }),
  })
  // The window starts where a window can be: inside the stage.
  .filter(
    c =>
      c.x + c.width <= AREA.width - WINDOWS_PADDING &&
      c.y + c.height <= AREA.height - WINDOWS_PADDING
  )

function resize(c: {
  direction: ResizeDirection
  x: number
  y: number
  width: number
  height: number
  dx: number
  dy: number
}) {
  return calculateResizeGeometry({
    area: AREA,
    direction: c.direction,
    minSize: MIN,
    maxSize: MAX,
    pointer: { x: 500 + c.dx, y: 500 + c.dy },
    start: {
      pointer: { x: 500, y: 500 },
      position: { x: c.x, y: c.y },
      size: { width: c.width, height: c.height },
    },
  })
}

describe('resize geometry invariants', () => {
  it('keeps the size between the app min and max on every edge', () => {
    fc.assert(
      fc.property(resizeCase, c => {
        const { size } = resize(c)
        expect(size.width).toBeGreaterThanOrEqual(MIN.width)
        expect(size.width).toBeLessThanOrEqual(MAX.width)
        expect(size.height).toBeGreaterThanOrEqual(MIN.height)
        expect(size.height).toBeLessThanOrEqual(MAX.height)
      }),
      { numRuns: 3000 }
    )
  })

  it('keeps the window inside the stage', () => {
    fc.assert(
      fc.property(resizeCase, c => {
        const { position, size } = resize(c)
        expect(position.x).toBeGreaterThanOrEqual(WINDOWS_PADDING)
        expect(position.y).toBeGreaterThanOrEqual(WINDOWS_PADDING)
        expect(position.x + size.width).toBeLessThanOrEqual(AREA.width - WINDOWS_PADDING)
        expect(position.y + size.height).toBeLessThanOrEqual(AREA.height - WINDOWS_PADDING)
      }),
      { numRuns: 3000 }
    )
  })

  it('holds the edge opposite the dragged one in place', () => {
    fc.assert(
      fc.property(resizeCase, c => {
        const { position, size } = resize(c)
        if (c.direction.includes('w')) expect(position.x + size.width).toBe(c.x + c.width)
        else expect(position.x).toBe(c.x)
        if (c.direction.includes('n')) expect(position.y + size.height).toBe(c.y + c.height)
        else expect(position.y).toBe(c.y)
      }),
      { numRuns: 3000 }
    )
  })

  // The shrunk counterexamples: dragging the left or top edge outward grew the
  // window past its max size, because those branches recomputed the size from
  // the clamped position after the max clamp had run.
  it('stops a left-edge drag at the max width', () => {
    const { position, size } = resize({
      direction: 'w',
      x: 400,
      y: 100,
      width: 600,
      height: 300,
      dx: -300,
      dy: 0,
    })
    expect(size.width).toBe(MAX.width)
    expect(position.x).toBe(380)
  })

  it('stops a top-edge drag at the max height', () => {
    const { position, size } = resize({
      direction: 'n',
      x: 100,
      y: 300,
      width: 400,
      height: 450,
      dx: 0,
      dy: -300,
    })
    expect(size.height).toBe(MAX.height)
    expect(position.y).toBe(290)
  })
})
