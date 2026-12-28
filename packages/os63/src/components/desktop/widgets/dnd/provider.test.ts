import type { SensorContext, UniqueIdentifier } from '@dnd-kit/core'
import { describe, expect, it } from 'vitest'
import { DESKTOP_GRID } from '../../../../core/constants/desktop-grid'
import { moveByCell } from './provider'

const press = (code: string) =>
  moveByCell(new KeyboardEvent('keydown', { code }), {
    active: 'widget' as UniqueIdentifier,
    context: {} as SensorContext,
    currentCoordinates: { x: 500, y: 300 },
  })

describe('moveByCell', () => {
  it('moves by a whole cell of the desktop, so what is held lands in the next one', () => {
    const cell = DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP
    expect(press('ArrowRight')).toEqual({ x: 500 + cell, y: 300 })
    expect(press('ArrowUp')).toEqual({ x: 500, y: 300 - cell })
  })

  it('leaves the other keys alone', () => {
    expect(press('KeyA')).toBeUndefined()
  })
})
