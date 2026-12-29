import { afterEach, describe, expect, it, vi } from 'vitest'
import { isMobileViewport } from './constants/layout'
import { toPhoneWindow } from './phone-window'
import type { Window } from './types'

const saved: Window = {
  appId: 'notes',
  id: 'notes-1',
  isClosable: true,
  isDraggable: true,
  isMaximizable: true,
  isMinimizable: true,
  isResizable: true,
  maxSize: { height: 2000, width: 2000 },
  menus: [],
  metadata: {},
  minSize: { height: 200, width: 300 },
  mountPolicy: 'unmount-minimized',
  position: { x: 300, y: 120 },
  size: { height: 600, width: 900 },
  state: 'normal',
  title: 'Notes',
  zIndex: 101,
}

const area = {
  height: 700,
  insets: { bottomInset: 80, dockHeight: 80, taskbarHeight: 0, titleBarHeight: 40, topInset: 40 },
  width: 390,
}

describe('toPhoneWindow', () => {
  it('fills the screen from edge to edge, and leaves the window its own place', () => {
    const before = structuredClone(saved)
    const shown = toPhoneWindow(saved, area)
    expect(shown).toMatchObject({
      isClosable: false,
      isDraggable: false,
      isMaximizable: false,
      isMinimizable: false,
      isResizable: false,
      position: { x: 0, y: -40 },
      size: { height: 820, width: 390 },
      state: 'maximized',
    })
    expect(saved).toEqual(before)
  })

  it('keeps a minimized window minimized', () => {
    expect(toPhoneWindow({ ...saved, state: 'minimized' }, area).state).toBe('minimized')
  })
})

describe('isMobileViewport', () => {
  afterEach(() => vi.unstubAllGlobals())

  const setScreen = (width: number, isPhoneOnItsSide: boolean) => {
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('matchMedia', () => ({ matches: isPhoneOnItsSide }))
  }

  it('is a narrow screen, or a phone on its side, and not a short desktop window', () => {
    setScreen(390, false)
    expect(isMobileViewport()).toBe(true)
    setScreen(852, true)
    expect(isMobileViewport()).toBe(true)
    setScreen(852, false)
    expect(isMobileViewport()).toBe(false)
  })
})
