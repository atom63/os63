import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DOCK_HEIGHT,
  getDesktopHeight,
  getWindowBehaviorInsets,
  readWindowConstraintArea,
  TASKBAR_HEIGHT,
  TITLE_BAR_HEIGHT,
} from './layout'

const originalInnerHeight = window.innerHeight
const originalInnerWidth = window.innerWidth

const PHONE_SAFE_AREA = 20

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height })
}

function renderDesktopChrome(system: 'macos' | 'windows') {
  const bottomChromeHeight = system === 'macos' ? DOCK_HEIGHT : TASKBAR_HEIGHT
  const stageHeight = 844 - (system === 'macos' ? TITLE_BAR_HEIGHT : 0) - bottomChromeHeight

  document.body.innerHTML = `
    <div data-os-system="${system}" data-slot="desktop-root">
      ${system === 'macos' ? '<div data-slot="desktop-menu-bar" style="height:${TITLE_BAR_HEIGHT}px"></div>' : ''}
      <div data-slot="desktop-window-stage" style="width:390px;height:${stageHeight}px"></div>
      <div data-slot="os-launcher-container" style="height:${bottomChromeHeight}px"></div>
    </div>
  `
}

describe('window layout metrics', () => {
  beforeEach(() => {
    setViewport(390, 844)
  })

  afterEach(() => {
    setViewport(originalInnerWidth, originalInnerHeight)
    document.body.innerHTML = ''
  })

  it('uses menu bar and dock container footprint for macOS shell geometry', () => {
    renderDesktopChrome('macos')

    expect(getWindowBehaviorInsets()).toMatchObject({
      topInset: TITLE_BAR_HEIGHT,
      bottomInset: DOCK_HEIGHT + PHONE_SAFE_AREA,
      dockHeight: DOCK_HEIGHT,
      taskbarHeight: 0,
    })
    expect(readWindowConstraintArea()).toMatchObject({
      width: 390,
      height: 844 - TITLE_BAR_HEIGHT - DOCK_HEIGHT,
    })
    expect(getDesktopHeight()).toBe(844 - TITLE_BAR_HEIGHT - DOCK_HEIGHT)
  })

  it('uses taskbar container footprint for Windows shell geometry', () => {
    renderDesktopChrome('windows')

    expect(getWindowBehaviorInsets()).toMatchObject({
      topInset: 0,
      bottomInset: TASKBAR_HEIGHT + PHONE_SAFE_AREA,
      dockHeight: 0,
      taskbarHeight: TASKBAR_HEIGHT,
    })
    expect(getDesktopHeight()).toBe(844 - TASKBAR_HEIGHT)
  })
})
