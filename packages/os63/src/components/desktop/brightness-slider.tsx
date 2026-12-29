import { Slider } from '@atom63/ui-react'
import {
  QUICK_SETTINGS_MIN_BRIGHTNESS,
  useQuickSettingsStore,
} from '../../stores/quick-settings-store'

/** Dims the desktop, from the Control Center or from quick settings. */
export function BrightnessSlider() {
  const brightness = useQuickSettingsStore(state => state.brightness)
  const setBrightness = useQuickSettingsStore(state => state.setBrightness)
  return (
    <Slider
      aria-label="Display brightness"
      getThumbAriaValueText={() => `${brightness}%`}
      max={100}
      min={QUICK_SETTINGS_MIN_BRIGHTNESS}
      onValueChange={value => setBrightness(typeof value === 'number' ? value : brightness)}
      step={1}
      value={brightness}
    />
  )
}
