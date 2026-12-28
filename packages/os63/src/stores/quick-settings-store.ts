import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'

const DEFAULT_BRIGHTNESS = 100
export const QUICK_SETTINGS_MIN_BRIGHTNESS = 10

interface QuickSettingsStore {
  brightness: number
  setBrightness: (value: number) => void
}

const storage = createOs63Storage<{ brightness?: number }>('quick-settings', { version: 1 })

function clampBrightness(value: number) {
  return Math.min(100, Math.max(QUICK_SETTINGS_MIN_BRIGHTNESS, Math.round(value)))
}

export const useQuickSettingsStore = create<QuickSettingsStore>()(set => ({
  brightness: clampBrightness(storage.read()?.brightness ?? DEFAULT_BRIGHTNESS),

  setBrightness: value => {
    const brightness = clampBrightness(value)
    set({ brightness })
    storage.write({ brightness })
  },
}))
