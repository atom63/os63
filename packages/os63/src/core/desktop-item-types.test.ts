import { describe, expect, it } from 'vitest'
import { WIDGET_SIZE_MAP, getWidgetGridSize } from './desktop-item-types'

describe('WIDGET_SIZE_MAP', () => {
  it('matches the desktop cell dimensions widgets are placed against today', () => {
    expect(WIDGET_SIZE_MAP).toEqual({
      small: { width: 2, height: 2 },
      medium: { width: 4, height: 2 },
      large: { width: 4, height: 4 },
    })
  })

  it('is exactly two desktop cells per widget unit', () => {
    expect(WIDGET_SIZE_MAP.medium.width / 2).toBe(2)
    expect(WIDGET_SIZE_MAP.medium.height / 2).toBe(1)
  })
})

describe('getWidgetGridSize', () => {
  it('returns the mapped size', () => {
    expect(getWidgetGridSize('small')).toEqual({ width: 2, height: 2 })
  })
})
