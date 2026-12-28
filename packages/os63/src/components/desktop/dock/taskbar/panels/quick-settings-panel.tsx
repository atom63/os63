import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import {
  QuickSettingsResetDesktop,
  QuickSettingsSystemToggle,
  QuickSettingsThemeToggle,
} from './quick-settings-actions'
import {
  QuickSettingsBatteryStatus,
  QuickSettingsBrightnessControl,
} from './quick-settings-controls'
import type { TaskbarPanelProps } from './types'

/** The panel over the end of the taskbar. The Mac has the Control Center. */
export function QuickSettingsPanel({ onClose, open }: TaskbarPanelProps) {
  return (
    <FlyoutPanel
      animation="slide"
      ariaLabel="Quick settings"
      backdropLabel="Close quick settings"
      chromeInset="launcher-bottom"
      contentClassName="me-3 mb-[calc(var(--os-launcher-height,3rem)+0.75rem)] w-[min(22rem,calc(100vw-2rem))] p-4"
      contentDataAttributes={{ 'data-taskbar-panel': 'quick-settings' }}
      contentSlot="os-quick-settings"
      direction="bottom"
      layerClassName="items-end justify-end"
      onClose={onClose}
      open={open}
    >
      <div className="grid grid-cols-1 gap-3">
        <div>
          <div className="text-base font-semibold">Quick settings</div>
          <div className="text-muted-foreground text-xs">Display and system</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <QuickSettingsThemeToggle />
          <QuickSettingsSystemToggle />
        </div>
        <QuickSettingsBatteryStatus />
        <QuickSettingsBrightnessControl />
        <div className="flex justify-end">
          <QuickSettingsResetDesktop />
        </div>
      </div>
    </FlyoutPanel>
  )
}
