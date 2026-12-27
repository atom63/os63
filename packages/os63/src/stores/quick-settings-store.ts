import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'

const DEFAULT_BRIGHTNESS = 100
const DEFAULT_VOLUME = 72
export const QUICK_SETTINGS_MIN_BRIGHTNESS = 10

interface QuickSettingsSnapshot {
  brightness: number
  volume: number
}

const storage = createOs63Storage<Partial<QuickSettingsSnapshot>>('quick-settings', { version: 1 })

interface QuickSettingsStore extends QuickSettingsSnapshot {
  setBrightness: (value: number) => void
  setVolume: (value: number) => void
}

function clampPercent(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)))
}

function clampBrightness(value: number) {
  return Math.min(100, Math.max(QUICK_SETTINGS_MIN_BRIGHTNESS, Math.round(value)))
}

function loadStoredSettings(): QuickSettingsSnapshot {
  const stored = storage.read()
  return {
    brightness: clampBrightness(stored?.brightness ?? DEFAULT_BRIGHTNESS),
    volume: clampPercent(stored?.volume ?? DEFAULT_VOLUME),
  }
}

export const useQuickSettingsStore = create<QuickSettingsStore>()((set, get) => ({
  ...loadStoredSettings(),

  setBrightness: value => {
    const brightness = clampBrightness(value)
    set({ brightness })
    storage.write({ brightness, volume: get().volume })
  },

  setVolume: value => {
    const volume = clampPercent(value)
    set({ volume })
    storage.write({ brightness: get().brightness, volume })
  },
}))
