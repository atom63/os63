import { Icons } from '@atom63/icons/icons'
import { Slider } from '@atom63/ui-react'
import { memo, type ReactNode, useCallback, useEffect, useState } from 'react'
import { cn } from '../../../../../core/cn'
import {
  QUICK_SETTINGS_MIN_BRIGHTNESS,
  useQuickSettingsStore,
} from '../../../../../stores/quick-settings-store'
import { AssetPreloader } from '../../../../asset-preloader'
import { QUICK_SETTINGS_SECTION_CLASS } from './quick-settings-actions'

type BrightnessIconLevel = 'high' | 'low'
type VolumeIconLevel = 'high' | 'low' | 'mute'

function getBrightnessIconLevel(brightness: number): BrightnessIconLevel {
  return brightness < 50 ? 'low' : 'high'
}

function QuickSettingsBrightnessIcon({
  className,
  level,
}: {
  className?: string
  level: BrightnessIconLevel
}) {
  return (
    <span
      aria-hidden
      className={cn('text-muted-foreground relative inline-flex size-4 shrink-0', className)}
      data-brightness-icon-level={level}
    >
      <Icons.wbSunny
        className={cn('absolute inset-0 size-4', level === 'low' ? 'opacity-100' : 'opacity-0')}
      />
      <Icons.sunny
        className={cn('absolute inset-0 size-4', level === 'high' ? 'opacity-100' : 'opacity-0')}
      />
    </span>
  )
}

function QuickSettingsVolumeIcon({
  className,
  level,
}: {
  className?: string
  level: VolumeIconLevel
}) {
  return (
    <span
      aria-hidden
      className={cn('text-muted-foreground relative inline-flex size-4 shrink-0', className)}
      data-volume-icon-level={level}
    >
      <Icons.volumeUp
        className={cn('absolute inset-0 size-4', level === 'high' ? 'opacity-100' : 'opacity-0')}
      />
      <Icons.volumeDown
        className={cn('absolute inset-0 size-4', level === 'low' ? 'opacity-100' : 'opacity-0')}
      />
      <Icons.volumeMute
        className={cn('absolute inset-0 size-4', level === 'mute' ? 'opacity-100' : 'opacity-0')}
      />
    </span>
  )
}

export function QuickSettingsIconPreload() {
  return (
    <AssetPreloader>
      <Icons.wbSunny className="size-4" />
      <Icons.sunny className="size-4" />
      <Icons.volumeUp className="size-4" />
      <Icons.volumeDown className="size-4" />
      <Icons.volumeMute className="size-4" />
    </AssetPreloader>
  )
}

function QuickSettingsSliderPanel({
  children,
  'data-slot': dataSlot,
  label,
}: {
  children: ReactNode
  'data-slot': string
  label: string
}) {
  return (
    <div className={QUICK_SETTINGS_SECTION_CLASS} data-slot={dataSlot}>
      <div className="text-sm font-medium">{label}</div>
      <div className="flex items-center gap-3">{children}</div>
    </div>
  )
}

function QuickSettingsSliderTrack({
  maxIcon,
  minIcon,
  slider,
}: {
  maxIcon: ReactNode
  minIcon: ReactNode
  slider: ReactNode
}) {
  return (
    <>
      <div className="text-muted-foreground flex size-4 shrink-0 items-center justify-center">
        {minIcon}
      </div>
      <div className="min-w-0 flex-1">{slider}</div>
      <div className="text-muted-foreground flex size-4 shrink-0 items-center justify-center">
        {maxIcon}
      </div>
    </>
  )
}

function QuickSettingsBrightnessControlComponent() {
  const brightness = useQuickSettingsStore(state => state.brightness)
  const setBrightness = useQuickSettingsStore(state => state.setBrightness)

  const handleBrightnessChange = useCallback(
    (value: number | readonly number[]) => {
      setBrightness(Array.isArray(value) ? (value[0] ?? brightness) : value)
    },
    [brightness, setBrightness]
  )

  const brightnessIconLevel = getBrightnessIconLevel(brightness)

  return (
    <QuickSettingsSliderPanel data-slot="os-quick-settings-display-control" label="Display">
      <QuickSettingsSliderTrack
        maxIcon={<QuickSettingsBrightnessIcon level={brightnessIconLevel} />}
        minIcon={<QuickSettingsBrightnessIcon level={brightnessIconLevel} />}
        slider={
          <Slider
            aria-label="Display brightness"
            aria-valuetext={`${brightness}%`}
            max={100}
            min={QUICK_SETTINGS_MIN_BRIGHTNESS}
            onValueChange={handleBrightnessChange}
            step={1}
            value={brightness}
          />
        }
      />
    </QuickSettingsSliderPanel>
  )
}

export const QuickSettingsBrightnessControl = memo(QuickSettingsBrightnessControlComponent)

function QuickSettingsVolumeControlComponent() {
  const setVolume = useQuickSettingsStore(state => state.setVolume)
  const volume = useQuickSettingsStore(state => state.volume)

  const handleVolumeChange = useCallback(
    (value: number | readonly number[]) => {
      setVolume(Array.isArray(value) ? (value[0] ?? volume) : value)
    },
    [setVolume, volume]
  )

  const leftVolumeIconLevel: VolumeIconLevel = volume === 0 ? 'mute' : 'low'

  return (
    <QuickSettingsSliderPanel data-slot="os-quick-settings-sound-control" label="Sound">
      <QuickSettingsSliderTrack
        maxIcon={<Icons.volumeUp aria-hidden className="size-4" />}
        minIcon={<QuickSettingsVolumeIcon level={leftVolumeIconLevel} />}
        slider={
          <Slider
            aria-label="Master volume"
            aria-valuetext={volume === 0 ? 'Muted' : `${volume}%`}
            className="min-w-0"
            max={100}
            min={0}
            onValueChange={handleVolumeChange}
            step={1}
            value={volume}
          />
        }
      />
    </QuickSettingsSliderPanel>
  )
}

export const QuickSettingsVolumeControl = memo(QuickSettingsVolumeControlComponent)

interface BatteryStatus {
  charging: boolean | null
  level: number | null
}

interface QuickSettingsBatteryManager extends EventTarget {
  charging: boolean
  level: number
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<QuickSettingsBatteryManager>
}

function readBatteryStatus(battery: QuickSettingsBatteryManager): BatteryStatus {
  return {
    charging: battery.charging,
    level: Math.round(battery.level * 100),
  }
}

function QuickSettingsBatteryStatusComponent() {
  const [batteryStatus, setBatteryStatus] = useState<BatteryStatus>({
    charging: null,
    level: null,
  })

  useEffect(() => {
    if (!('getBattery' in navigator)) {
      return
    }

    let batteryManager: QuickSettingsBatteryManager | null = null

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

  const level = batteryStatus.level
  const hasBattery = level !== null
  const charging = batteryStatus.charging === true

  return (
    <div className={QUICK_SETTINGS_SECTION_CLASS} data-slot="os-quick-settings-battery-status">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <Icons.battery aria-hidden className="text-muted-foreground size-4" />
          <span className="font-medium">Battery</span>
        </div>
        <span className="text-muted-foreground text-xs">
          {hasBattery ? (
            <>
              {level}%{charging ? ' · Charging' : ''}
            </>
          ) : (
            'Unavailable'
          )}
        </span>
      </div>
    </div>
  )
}

export const QuickSettingsBatteryStatus = memo(QuickSettingsBatteryStatusComponent)
