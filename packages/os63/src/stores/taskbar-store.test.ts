import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const load = async () => {
  vi.resetModules()
  return import('./taskbar-store')
}

describe('Taskbar settings', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => localStorage.clear())

  it('are still there after a reload, without what is damaged', async () => {
    const first = await load()
    first.changeTaskbarSettings({ autoHides: true, showsSearch: 'no' as unknown as boolean })
    const second = await load()
    expect(second.useTaskbarSettings.getState()).toEqual({
      autoHides: true,
      showsSearch: true,
      showsTaskView: true,
      showsWidgets: true,
    })
  })

  it('go back to the defaults once cleared', async () => {
    const first = await load()
    first.changeTaskbarSettings({ showsWidgets: false })
    first.clearTaskbarSettings()
    const second = await load()
    expect(second.useTaskbarSettings.getState().showsWidgets).toBe(true)
  })
})
