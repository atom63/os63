import { describe, expect, it } from 'vitest'
import { getDockRunningAppClickAction } from './dock-click-behavior'

describe('getDockRunningAppClickAction', () => {
  it('launches when no window exists', () => {
    expect(
      getDockRunningAppClickAction({
        clickRunningApp: 'focus-or-minimize',
        isFocused: false,
      })
    ).toBe('launch')
  })

  it('restores a minimized window', () => {
    expect(
      getDockRunningAppClickAction({
        clickRunningApp: 'focus-or-minimize',
        isFocused: false,
        state: 'minimized',
      })
    ).toBe('restore')
  })

  it('focuses an unfocused running Windows taskbar app instead of minimizing it', () => {
    expect(
      getDockRunningAppClickAction({
        clickRunningApp: 'focus-or-minimize',
        isFocused: false,
        state: 'normal',
      })
    ).toBe('focus')
  })

  it('minimizes only the already-focused running Windows taskbar app', () => {
    expect(
      getDockRunningAppClickAction({
        clickRunningApp: 'focus-or-minimize',
        isFocused: true,
        state: 'normal',
      })
    ).toBe('minimize')
  })

  it('keeps macOS-style launcher clicks focused without toggling minimize', () => {
    expect(
      getDockRunningAppClickAction({
        clickRunningApp: 'focus-window',
        isFocused: true,
        state: 'normal',
      })
    ).toBe('focus')
  })
})
