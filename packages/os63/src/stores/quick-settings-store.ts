import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'

const DEFAULT_BRIGHTNESS = 100
export const QUICK_SETTINGS_MIN_BRIGHTNESS = 10

interface QuickSettings {
  brightness: number
  /** Warmer colours, as for the evening. */
  isNightShift: boolean
}

interface QuickSettingsStore extends QuickSettings {
  setBrightness: (value: number) => void
  setNightShift: (isOn: boolean) => void
}

const storage = createOs63Storage<Partial<QuickSettings>>('quick-settings', { version: 1 })

function clampBrightness(value: number) {
  return Math.min(100, Math.max(QUICK_SETTINGS_MIN_BRIGHTNESS, Math.round(value)))
}

const saved = storage.read()

export const useQuickSettingsStore = create<QuickSettingsStore>()((set, get) => {
  const update = (change: Partial<QuickSettings>) => {
    set(change)
    const { brightness, isNightShift } = get()
    storage.write({ brightness, isNightShift })
  }

  return {
    brightness: clampBrightness(saved?.brightness ?? DEFAULT_BRIGHTNESS),
    isNightShift: saved?.isNightShift === true,
    setBrightness: value => update({ brightness: clampBrightness(value) }),
    setNightShift: isNightShift => update({ isNightShift }),
  }
})
