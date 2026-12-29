import { describe, expect, it } from 'vitest'
import { describeBattery, getBatteryIcon } from './battery-icon'

const status = (level: number | null, charging = false) => ({ charging, level })

describe('battery icon', () => {
  it('draws the battery about as full as it is', () => {
    expect(getBatteryIcon(status(100))).toBe('batteryFull')
    expect(getBatteryIcon(status(60))).toBe('battery')
    expect(getBatteryIcon(status(20))).toBe('batteryLow')
    expect(getBatteryIcon(status(20, true))).toBe('batteryCharging')
  })

  it('draws and says nothing for a device that reports none', () => {
    expect(getBatteryIcon(status(null))).toBeNull()
    expect(describeBattery(status(null))).toBeNull()
  })
})
