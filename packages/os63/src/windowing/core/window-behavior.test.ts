import { describe, expect, it, vi } from 'vitest'
import type { WindowConstraintArea } from './constants/layout'
import { calculateSnapBounds, getSnapDirectionForPoint } from './window-behavior'

vi.mock('./constants/layout', async importOriginal => {
  const actual = await importOriginal<typeof import('./constants/layout')>()
  return {
    ...actual,
    viewportPointToStagePoint: (point: { x: number; y: number }) => point,
    readWindowConstraintArea: () => TEST_AREA,
  }
})

const TEST_AREA = {
  width: 1200,
  height: 800,
  insets: {
    titleBarHeight: 40,
    dockHeight: 72,
    taskbarHeight: 0,
    safeAreaBottom: 0,
    topInset: 40,
    bottomInset: 72,
  },
} satisfies WindowConstraintArea

describe('window behavior', () => {
  it('prioritizes corner snap zones over edge zones', () => {
    expect(getSnapDirectionForPoint({ x: 4, y: 4 }, TEST_AREA)).toBe('top-left')
    expect(getSnapDirectionForPoint({ x: 1198, y: 4 }, TEST_AREA)).toBe('top-right')
  })

  it('detects bottom snap zones in stage coordinates', () => {
    expect(getSnapDirectionForPoint({ x: 600, y: 790 }, TEST_AREA)).toBe('bottom')
    expect(getSnapDirectionForPoint({ x: 1198, y: 790 }, TEST_AREA)).toBe('bottom-right')
  })

  it('calculates half-screen snap bounds', () => {
    expect(calculateSnapBounds('left', TEST_AREA)).toEqual({
      position: { x: 0, y: 0 },
      size: { width: 600, height: 800 },
    })
  })

  it('calculates quarter-screen snap bounds', () => {
    expect(calculateSnapBounds('bottom-right', TEST_AREA)).toEqual({
      position: { x: 600, y: 400 },
      size: { width: 600, height: 400 },
    })
  })
})
