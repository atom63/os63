import { describe, expect, it } from 'vitest'
import {
  compactWindowZIndexes,
  getNextWindowZIndex,
  WINDOW_Z_BASE,
  WINDOW_Z_CEILING,
} from './window-layers'

describe('window layers', () => {
  it('allocates window z-indexes inside the window band', () => {
    expect(getNextWindowZIndex(WINDOW_Z_BASE)).toBe(WINDOW_Z_BASE + 1)
  })

  it('wraps allocation before windows escape the layer ceiling', () => {
    expect(getNextWindowZIndex(WINDOW_Z_CEILING)).toBe(WINDOW_Z_BASE + 1)
  })

  it('compacts windows while preserving relative stacking order', () => {
    const compacted = compactWindowZIndexes([
      { id: 'a', zIndex: 1200 },
      { id: 'b', zIndex: 1002 },
      { id: 'c', zIndex: 1100 },
    ])

    expect(compacted).toEqual([
      { id: 'b', zIndex: WINDOW_Z_BASE + 1 },
      { id: 'c', zIndex: WINDOW_Z_BASE + 2 },
      { id: 'a', zIndex: WINDOW_Z_BASE + 3 },
    ])
  })
})
