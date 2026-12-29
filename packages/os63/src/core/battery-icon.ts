import type { IconName } from '@atom63/icons/icons'
import type { BatteryStatus } from './hooks/use-battery'

/** The battery drawn about as full as it is. Null where the device has none, or does not tell. */
export function getBatteryIcon({ charging, level }: BatteryStatus): IconName | null {
  if (level === null) return null
  if (charging) return 'batteryCharging'
  if (level >= 90) return 'batteryFull'
  return level <= 20 ? 'batteryLow' : 'battery'
}

/** "80%", and whether it is charging. */
export function describeBattery({ charging, level }: BatteryStatus): string | null {
  if (level === null) return null
  return charging && level < 100 ? `${level}%, charging` : `${level}%`
}
