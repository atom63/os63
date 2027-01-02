import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const load = async () => {
  vi.resetModules()
  return import('./dock-store')
}

describe('Dock settings', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('are still there after a reload', async () => {
    const first = await load()
    first.changeDockSettings({ autoHides: true, size: 64 })
    const second = await load()
    expect(second.useDockSettings.getState()).toMatchObject({ autoHides: true, size: 64 })
  })

  it('leave out what is damaged or out of range', async () => {
    const first = await load()
    first.changeDockSettings({
      autoHides: 'yes' as unknown as boolean,
      magnification: Number.NaN,
      minimizeEffect: 'suck' as unknown as 'genie',
      size: 5000,
    })
    const second = await load()
    expect(second.useDockSettings.getState()).toMatchObject({
      autoHides: false,
      magnification: 24,
      minimizeEffect: 'genie',
      size: second.DOCK_SIZE_RANGE.max,
    })
  })

  it('go back to the defaults once cleared', async () => {
    const first = await load()
    first.changeDockSettings({ size: 64 })
    first.clearDockSettings()
    const second = await load()
    expect(second.useDockSettings.getState().size).toBe(48)
  })
})
