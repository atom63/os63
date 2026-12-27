import { describe, expect, it } from 'vitest'
import { APP_ICON_THEMES, getAppIconTheme, PRIMARY_APP_ICON_THEME } from './icon-themes'

describe('app icon themes', () => {
  it('resolves assigned color themes per app', () => {
    expect(getAppIconTheme('finder', 'color')).toBe(APP_ICON_THEMES.finder)
  })

  it('uses the mono surface plate without a border', () => {
    expect(getAppIconTheme('finder', 'neutral')).toBeUndefined()
  })

  it('uses one primary-tinted theme across apps', () => {
    expect(getAppIconTheme('halftone', 'primary')).toBe(PRIMARY_APP_ICON_THEME)
    expect(getAppIconTheme('finder', 'primary')).toBe(PRIMARY_APP_ICON_THEME)
  })

  it('treats the start menu trigger like a launcher icon', () => {
    expect(getAppIconTheme('start-menu', 'color')).toBe(APP_ICON_THEMES['start-menu'])
    expect(getAppIconTheme('start-menu', 'neutral')).toBeUndefined()
    expect(getAppIconTheme('start-menu', 'primary')).toBe(PRIMARY_APP_ICON_THEME)
  })
})
