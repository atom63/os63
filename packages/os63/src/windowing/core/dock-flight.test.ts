import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDockFlight, getMinimizeTarget, getRestoreOrigin } from './dock-flight'
import type { LaunchOriginRect, Window } from './types'

const place = (selector: string, rect: { height: number; width: number; x: number; y: number }) => {
  const element = document.querySelector(selector)
  if (!element) throw new Error(`No ${selector}`)
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(rect as DOMRect)
}

const getWindow = (launchOrigin?: LaunchOriginRect) =>
  ({
    appId: 'notes',
    id: 'w1',
    launchOrigin,
    position: { x: 100, y: 60 },
    size: { height: 400, width: 600 },
  }) as Window

describe('the way between a window and the Dock', () => {
  afterEach(() => {
    document.body.replaceChildren()
    vi.restoreAllMocks()
  })

  it('puts the middle of the window over the middle of its place', () => {
    document.body.innerHTML = '<div data-slot="desktop-window-stage"></div>'
    place('[data-slot="desktop-window-stage"]', { height: 700, width: 1200, x: 0, y: 30 })
    const flight = getDockFlight(
      getWindow({ height: 48, source: 'dock', width: 48, x: 800, y: 720 })
    )
    if (!flight) throw new Error('No flight')
    const [x = 0, y = 0] = flight.transformOrigin.split(' ').map(Number.parseFloat)
    // Where a scale about that origin takes the middle of the window, on the page.
    const at = (origin: number, middle: number) => origin + (middle - origin) * flight.scale
    expect(100 + at(x, 300)).toBeCloseTo(824)
    expect(30 + 60 + at(y, 200)).toBeCloseTo(744)
    expect(600 * flight.scale).toBeCloseTo(48)
  })

  it('has nowhere to go without a Dock', () => {
    document.body.innerHTML =
      '<button data-launch-origin-app-id="notes" data-launch-origin-source="taskbar"></button>'
    expect(getMinimizeTarget(getWindow())).toBeUndefined()
    expect(getRestoreOrigin(getWindow())).toBeUndefined()
    expect(getDockFlight(getWindow())).toBeNull()
  })

  it('goes to the end of the minimized windows, or into the icon of the app', () => {
    document.body.innerHTML =
      '<button data-launch-origin-app-id="notes" data-launch-origin-source="dock"></button>'
    place('button', { height: 48, width: 48, x: 300, y: 720 })
    expect(getMinimizeTarget(getWindow())).toMatchObject({ width: 48, x: 300 })
    document.body.insertAdjacentHTML('beforeend', '<span data-minimized-windows-end></span>')
    place('span', { height: 48, width: 0, x: 900, y: 720 })
    expect(getMinimizeTarget(getWindow())).toMatchObject({ width: 48, x: 876 })
  })
})
