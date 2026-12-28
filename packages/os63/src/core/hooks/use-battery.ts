import { useEffect, useState } from 'react'

export interface BatteryStatus {
  charging: boolean | null
  level: number | null
}

interface BatteryManager extends EventTarget {
  charging: boolean
  level: number
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManager>
}

function readBatteryStatus(battery: BatteryManager): BatteryStatus {
  return {
    charging: battery.charging,
    level: Math.round(battery.level * 100),
  }
}

/** The battery of the visitor's own device. No level where the browser does not tell. */
export function useBattery(): BatteryStatus {
  const [batteryStatus, setBatteryStatus] = useState<BatteryStatus>({
    charging: null,
    level: null,
  })

  useEffect(() => {
    if (!('getBattery' in navigator)) {
      return
    }

    let batteryManager: BatteryManager | null = null

    const syncBattery = () => {
      if (!batteryManager) {
        return
      }
      setBatteryStatus(readBatteryStatus(batteryManager))
    }

    const navigatorWithBattery = navigator as NavigatorWithBattery
    // `getBattery()` rejects in some browsers/contexts (e.g. insecure origins, or when
    // the permission is denied). Swallow that explicitly: no battery means we simply
    // keep the null status and render nothing.
    navigatorWithBattery.getBattery?.().then(
      battery => {
        batteryManager = battery
        syncBattery()
        battery.addEventListener('levelchange', syncBattery)
        battery.addEventListener('chargingchange', syncBattery)
      },
      () => {
        // No battery info available — keep the null status (the control renders nothing).
      }
    )

    return () => {
      if (!batteryManager) {
        return
      }
      batteryManager.removeEventListener('levelchange', syncBattery)
      batteryManager.removeEventListener('chargingchange', syncBattery)
    }
  }, [])

  return batteryStatus
}
