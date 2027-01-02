import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { changeDockSettings } from '../../stores/dock-store'
import { getFlightTime, getGenieDuration, startGenie, useGenie } from './genie-store'
import type { LaunchOriginRect, Window } from './types'
import { captureWindowSnapshot, dropWindowSnapshot } from './window-snapshot'

const win = {
  id: 'a',
  position: { x: 100, y: 50 },
  size: { height: 300, width: 400 },
} as Window
const place = { height: 40, source: 'dock', width: 40, x: 600, y: 700 } as LaunchOriginRect
const getFlight = () => useGenie.getState().flights.get('a')

describe('startGenie', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    document.body.innerHTML = '<div data-window-id="a"><div data-slot="window"></div></div>'
    captureWindowSnapshot('a')
  })
  afterEach(() => {
    useGenie.getState().end('a')
    dropWindowSnapshot('a')
    changeDockSettings({ minimizeEffect: 'genie' })
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('turns around where it is, and only has the way back to go', () => {
    startGenie(win, place, 'dock')
    const whole = getFlight()
    if (!whole) throw new Error('no flight')
    vi.advanceTimersByTime(getGenieDuration(whole) * 250)
    startGenie(win, place, 'window')
    const back = getFlight()
    expect(back).toMatchObject({ hasLanded: false, towards: 'window' })
    expect(back && getFlightTime(back)).toBeCloseTo(getGenieDuration(whole) / 4)
  })

  it('leaves out what moves for someone who asked for less of it', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    startGenie(win, place, 'dock')
    expect(getFlight()).toBeUndefined()
  })

  it('stays away from the taskbar, a phone and the scale effect', () => {
    startGenie(win, { ...place, source: 'taskbar' }, 'dock')
    expect(getFlight()).toBeUndefined()
    changeDockSettings({ minimizeEffect: 'scale' })
    startGenie(win, place, 'dock')
    expect(getFlight()).toBeUndefined()
    changeDockSettings({ minimizeEffect: 'genie' })
    document.querySelector('[data-window-id]')?.setAttribute('data-window-phone', '')
    startGenie(win, place, 'dock')
    expect(getFlight()).toBeUndefined()
  })
})
