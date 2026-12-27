import fc from 'fast-check'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DesktopItem, DesktopItemPosition, DesktopItemSize } from '../core/desktop-item-types'
import {
  findNearestAvailablePosition,
  findNextAvailablePosition,
  isPositionOccupied,
} from './desktop-grid-collision'

// Implicit invariants of desktop placement: a slot the search hands back is
// free and on the grid, and the search gives up only when the grid has no
// free slot of that size. "Nearest" means no free slot is closer.

const grid = { cols: 8, rows: 6 }

vi.mock('../core/constants/desktop-grid', () => ({
  getMaxGridColumns: () => grid.cols,
  getMaxGridRows: () => grid.rows,
}))

const sizeArb = fc.record({
  width: fc.integer({ min: 1, max: 3 }),
  height: fc.integer({ min: 1, max: 3 }),
})

// 1×1 icons anywhere, including off the current grid (a desktop saved on a
// bigger window keeps its positions until the next relayout).
const itemsArb = fc
  .array(fc.record({ x: fc.integer({ min: 0, max: 11 }), y: fc.integer({ min: 0, max: 8 }) }), {
    maxLength: 40,
  })
  .map(
    positions =>
      new Map<string, DesktopItem>(
        positions.map((position, index) => [
          `app-${index}`,
          { id: `app-${index}`, type: 'app', appId: `app-${index}`, position },
        ])
      )
  )

function freeSlots(items: Map<string, DesktopItem>, size: DesktopItemSize, excludeId?: string) {
  const slots: DesktopItemPosition[] = []
  for (let x = 0; x + size.width <= grid.cols; x++) {
    for (let y = 0; y + size.height <= grid.rows; y++) {
      if (!isPositionOccupied(items, { x, y }, size, excludeId)) slots.push({ x, y })
    }
  }
  return slots
}

const onGrid = (p: DesktopItemPosition, size: DesktopItemSize) =>
  p.x >= 0 && p.y >= 0 && p.x + size.width <= grid.cols && p.y + size.height <= grid.rows

const chebyshev = (a: DesktopItemPosition, b: DesktopItemPosition) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))

describe('desktop placement invariants', () => {
  beforeEach(() => {
    grid.cols = 8
    grid.rows = 6
  })

  it('finds a free slot on the desktop whenever one exists', () => {
    fc.assert(
      fc.property(itemsArb, sizeArb, (items, size) => {
        const found = findNextAvailablePosition(items, size)
        const free = freeSlots(items, size)
        if (free.length === 0) {
          expect(found).toBeNull()
          return
        }
        expect(found).not.toBeNull()
        if (found) {
          expect(onGrid(found, size)).toBe(true)
          expect(isPositionOccupied(items, found, size)).toBe(false)
        }
      }),
      { numRuns: 1500 }
    )
  })

  it('finds the nearest free slot from any start, on or off the desktop', () => {
    fc.assert(
      fc.property(
        itemsArb,
        sizeArb,
        fc.record({ x: fc.integer({ min: 0, max: 24 }), y: fc.integer({ min: 0, max: 18 }) }),
        (items, size, from) => {
          const found = findNearestAvailablePosition(items, from, size)
          const free = freeSlots(items, size)
          if (free.length === 0) {
            expect(found).toBeNull()
            return
          }
          expect(found).not.toBeNull()
          if (found) {
            expect(onGrid(found, size)).toBe(true)
            expect(isPositionOccupied(items, found, size)).toBe(false)
            const best = Math.min(...free.map(slot => chebyshev(slot, from)))
            expect(chebyshev(found, from)).toBe(best)
          }
        }
      ),
      { numRuns: 1500 }
    )
  })

  // Shrunk counterexample: a 2×2 widget saved at column 20 on a wide window,
  // resized after the window narrowed to 8 columns. The spiral stopped at
  // distance max(cols, rows) = 8, short of every free slot, so the resize was
  // refused on an empty desktop.
  it('places a widget saved past the right edge on an empty desktop', () => {
    const found = findNearestAvailablePosition(new Map(), { x: 20, y: 0 }, { width: 2, height: 2 })
    expect(found).toEqual({ x: 6, y: 0 })
  })
})
