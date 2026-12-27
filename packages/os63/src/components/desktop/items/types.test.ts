import { describe, expect, it } from 'vitest'
import * as canonical from '../../../core/desktop-item-types'
import * as reexport from './types'
import { getWidgetGridSize, WIDGET_SIZE_MAP } from './types'

describe('items/types re-export', () => {
  it('re-exports every canonical runtime member', () => {
    for (const key of Object.keys(canonical)) {
      expect(reexport).toHaveProperty(key)
    }
  })

  it('shares the same WIDGET_SIZE_MAP identity and helper behavior', () => {
    expect(reexport.WIDGET_SIZE_MAP).toBe(canonical.WIDGET_SIZE_MAP)
    expect(getWidgetGridSize('medium')).toEqual(WIDGET_SIZE_MAP.medium)
  })
})
