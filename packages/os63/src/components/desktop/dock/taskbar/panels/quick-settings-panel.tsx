import { type IconName, Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { type KeyboardEvent, useId, useRef } from 'react'
import { describeBattery, getBatteryIcon } from '../../../../../core/battery-icon'
import { cn } from '../../../../../core/cn'
import { useBattery } from '../../../../../core/hooks/use-battery'
import { useFullScreen } from '../../../../../core/hooks/use-full-screen'
import { useOs63 } from '../../../../../provider'
import { useQuickSettingsStore } from '../../../../../stores/quick-settings-store'
import { useWindowManager } from '../../../../../windowing'
import { AssetPreloader } from '../../../../asset-preloader'
import { BrightnessSlider } from '../../../brightness-slider'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { useFocusWhileOpen } from '../../../flyout-panel/use-focus-while-open'
import type { TaskbarPanelProps } from './types'

interface Tile {
  icon: IconName
  isOn: boolean
  label: string
  onToggle: () => void
}

/** A wide button that fills while it is on, with its name under it. */
function QuickToggle({ icon, isOn, label, onToggle }: Tile) {
  const labelId = useId()
  const Icon = Icons[icon]
  return (
    <div className="gap-item flex min-w-0 flex-col items-center">
      <Button
        aria-labelledby={labelId}
        aria-pressed={isOn}
        className="w-full"
        onClick={onToggle}
        size="xl"
        type="button"
        variant={isOn ? 'primary' : 'outline'}
      >
        <Icon aria-hidden />
      </Button>
      <span className="max-w-full truncate text-xs" id={labelId}>
        {label}
      </span>
    </div>
  )
}

function QuickSettings({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusWhileOpen(ref)
  const { theme } = useOs63()
  const battery = useBattery()
  const fullScreen = useFullScreen()
  const { isNightShift, setNightShift } = useQuickSettingsStore()
  const launchApp = useWindowManager(state => state.launchApp)
  const batteryIcon = getBatteryIcon(battery)
  const BatteryIcon = batteryIcon && Icons[batteryIcon]

  const tiles: Tile[] = [
    {
      icon: 'nightlight',
      isOn: isNightShift,
      label: 'Night light',
      onToggle: () => setNightShift(!isNightShift),
    },
  ]
  if (theme) {
    const isDark = theme.theme === 'dark'
    tiles.unshift({
      icon: 'appearance',
      isOn: isDark,
      label: 'Dark mode',
      onToggle: () => theme.setTheme(isDark ? 'light' : 'dark'),
    })
  }
  if (fullScreen.isSupported) {
    tiles.push({
      icon: 'maximize',
      isOn: fullScreen.isFullScreen,
      label: 'Full screen',
      onToggle: fullScreen.toggle,
    })
  }

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    onClose()
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape from any control inside
    <div className="outline-none" onKeyDown={closeOnEscape} ref={ref} tabIndex={-1}>
      <div className="flex flex-col gap-4 p-6 pb-5">
        <div className={cn('grid grid-cols-2 gap-3', tiles.length > 2 && 'grid-cols-3')}>
          {tiles.map(tile => (
            <QuickToggle key={tile.label} {...tile} />
          ))}
        </div>
        {/* The end padding is half the thumb, so at 100% it stops on the tiles' edge. */}
        <div className="flex items-center gap-4 pe-2">
          <Icons.sunny aria-hidden className="size-5 shrink-0" />
          <BrightnessSlider />
        </div>
      </div>
      <div className="border-border/50 bg-muted/50 flex h-12 items-center justify-between border-t ps-6 pe-3">
        <span className="gap-item flex items-center text-xs">
          {BatteryIcon && (
            <>
              <BatteryIcon aria-hidden className="size-4" />
              <span className="sr-only">Battery</span>
              {describeBattery(battery)}
            </>
          )}
        </span>
        <Button
          aria-label="All settings"
          onClick={() => {
            void launchApp('settings')
            onClose()
          }}
          size="icon-sm"
          title="All settings"
          tone="muted"
          type="button"
          variant="ghost"
        >
          <Icons.settings aria-hidden />
        </Button>
      </div>
    </div>
  )
}

/** The panel over the end of the taskbar. The Mac has the Control Center. */
export function QuickSettingsPanel({ onClose, open }: TaskbarPanelProps) {
  return (
    <FlyoutPanel
      ariaLabel="Quick settings"
      backdropLabel="Close quick settings"
      contentClassName="me-3 mb-[calc(var(--os-launcher-height,3rem)+0.75rem)] w-[min(22.5rem,calc(100vw-1.5rem))]"
      contentDataAttributes={{ 'data-taskbar-panel': 'quick-settings' }}
      contentSlot="os-quick-settings"
      layerClassName="items-end justify-end"
      onClose={onClose}
      open={open}
    >
      <QuickSettings onClose={onClose} />
    </FlyoutPanel>
  )
}

export function QuickSettingsIconPreload() {
  return (
    <AssetPreloader>
      <Icons.wbSunny className="size-4" />
      <Icons.sunny className="size-4" />
      <Icons.battery className="size-4" />
      <Icons.batteryCharging className="size-4" />
      <Icons.batteryFull className="size-4" />
      <Icons.batteryLow className="size-4" />
      <Icons.maximize className="size-4" />
      <Icons.appearance className="size-4" />
      <Icons.nightlight className="size-4" />
      <Icons.settings className="size-4" />
    </AssetPreloader>
  )
}
