import { Icons } from '@atom63/icons/icons'
import { Slider } from '@atom63/ui-react'
import { memo, type ReactNode, useCallback } from 'react'
import { cn } from '../../../../../core/cn'
import {
  QUICK_SETTINGS_MIN_BRIGHTNESS,
  useQuickSettingsStore,
} from '../../../../../stores/quick-settings-store'
import { useBattery } from '../../../../../core/hooks/use-battery'
import { AssetPreloader } from '../../../../asset-preloader'
import { QUICK_SETTINGS_SECTION_CLASS } from './quick-settings-actions'

type BrightnessIconLevel = 'high' | 'low'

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

export function QuickSettingsIconPreload() {
  return (
    <AssetPreloader>
      <Icons.wbSunny className="size-4" />
      <Icons.sunny className="size-4" />
      <Icons.battery className="size-4" />
      <Icons.batteryCharging className="size-4" />
      <Icons.maximize className="size-4" />
      <Icons.appearance className="size-4" />
      <Icons.nightlight className="size-4" />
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

function QuickSettingsBatteryStatusComponent() {
  const batteryStatus = useBattery()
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
