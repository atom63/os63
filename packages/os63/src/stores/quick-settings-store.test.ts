import { beforeEach, expect, it, vi } from 'vitest'
import { createOs63Storage } from '../core/storage'

beforeEach(() => {
  localStorage.clear()
  vi.resetModules()
})

it('keeps a brightness saved before Night Shift existed', async () => {
  createOs63Storage<{ brightness: number }>('quick-settings', { version: 1 }).write({
    brightness: 60,
  })
  const { useQuickSettingsStore } = await import('./quick-settings-store')
  expect(useQuickSettingsStore.getState()).toMatchObject({ brightness: 60, isNightShift: false })
})
