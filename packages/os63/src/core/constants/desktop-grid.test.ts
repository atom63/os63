import { describe, expect, it } from 'vitest'
import { gridToPixel, pixelToGrid } from './desktop-grid'

// Documents the coordinate contract the catalog drag-to-create relies on:
// the desktop drop maps the overlay rect back to a grid cell via pixelToGrid,
// so pixelToGrid(gridToPixel(cell)) must return the original cell.
describe('desktop grid coordinate mapping', () => {
  it('round-trips grid cells through pixel space', () => {
    for (const cell of [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 2, y: 3 },
    ]) {
      const pixel = gridToPixel(cell.x, cell.y)
      expect(pixelToGrid(pixel.x, pixel.y)).toEqual(cell)
    }
  })

  it('snaps to the nearest cell and clamps to non-negative bounds', () => {
    const origin = gridToPixel(0, 0)
    // A point slightly past the origin still resolves to cell (0, 0).
    expect(pixelToGrid(origin.x + 4, origin.y + 4)).toEqual({ x: 0, y: 0 })
    // Points above/left of the grid clamp to 0 rather than going negative.
    expect(pixelToGrid(origin.x - 9999, origin.y - 9999)).toEqual({ x: 0, y: 0 })
  })
})
