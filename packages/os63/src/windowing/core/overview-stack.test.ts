import { describe, expect, it } from 'vitest'
import { getOverviewWindowZIndex, OVERVIEW_Z_INDEX } from './overview-stack'

describe('overview stack', () => {
  it('places overview windows above the launcher layer', () => {
    expect(getOverviewWindowZIndex(0, 3, false)).toBeGreaterThan(900)
    expect(OVERVIEW_Z_INDEX.backdrop).toBeGreaterThan(900)
  })

  it('raises hovered overview windows above siblings', () => {
    expect(getOverviewWindowZIndex(1, 3, true)).toBeGreaterThan(
      getOverviewWindowZIndex(1, 3, false)
    )
  })

  it('keeps every thumbnail (even hovered) below the label layer for realistic counts', () => {
    // getOverviewWindowZIndex maxes at windowBase + 2*total; the label layer
    // must stay above that so per-window labels never get covered.
    for (let total = 1; total <= 12; total++) {
      for (let index = 0; index < total; index++) {
        expect(getOverviewWindowZIndex(index, total, true)).toBeLessThan(OVERVIEW_Z_INDEX.label)
      }
    }
  })
})
