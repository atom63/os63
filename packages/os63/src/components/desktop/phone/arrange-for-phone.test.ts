import { describe, expect, it } from 'vitest'
import type { DesktopItem } from '../items/types'
import { arrangeForPhone } from './arrange-for-phone'

const widget = (id: string, x: number, y: number, more = {}): DesktopItem => ({
  id,
  position: { x, y },
  sizeVariant: 'medium',
  type: 'widget',
  widgetId: id,
  ...more,
})
const app = (id: string, x: number, y: number, more = {}): DesktopItem => ({
  appId: id,
  id,
  position: { x, y },
  type: 'app',
  ...more,
})

describe('arrangeForPhone', () => {
  it('reads the desktop row by row, widgets apart from icons', () => {
    const { icons, widgets } = arrangeForPhone([
      app('c', 5, 2),
      widget('weather', 0, 2),
      app('b', 6, 0),
      widget('clock', 0, 0),
      app('a', 5, 0),
    ])
    expect(widgets.map(({ id }) => id)).toEqual(['clock', 'weather'])
    expect(icons.map(({ id }) => id)).toEqual(['a', 'b', 'c'])
  })

  it('goes by the place and size the person chose, not what a small screen made of them', () => {
    const { icons, widgets } = arrangeForPhone([
      app('moved', 0, 0, { preferredPosition: { x: 0, y: 9 } }),
      app('still', 0, 5),
      widget('clock', 0, 0, { originalSizeVariant: 'large', sizeVariant: 'small' }),
    ])
    expect(icons.map(({ id }) => id)).toEqual(['still', 'moved'])
    expect(widgets[0]?.sizeVariant).toBe('large')
  })
})
