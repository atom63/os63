import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { getLauncherFlyoutLayout } from './panel-layout'
import {
  QuickSettingsResetDesktop,
  QuickSettingsSystemToggle,
  QuickSettingsThemeToggle,
} from './quick-settings-actions'
import {
  QuickSettingsBatteryStatus,
  QuickSettingsBrightnessControl,
  QuickSettingsVolumeControl,
} from './quick-settings-controls'
import type { TaskbarPanelProps } from './types'

export function QuickSettingsPanel({ anchor = 'taskbar', onClose, open }: TaskbarPanelProps) {
  const layout = getLauncherFlyoutLayout(anchor)

  return (
    <FlyoutPanel
      animation={layout.quickSettingsAnimation}
      ariaLabel="Quick settings"
      backdropLabel="Close quick settings"
      chromeInset={layout.chromeInset}
      contentClassName={layout.quickSettingsContentClassName}
      contentDataAttributes={{ 'data-taskbar-panel': 'quick-settings' }}
      contentSlot="os-quick-settings"
      direction={layout.quickSettingsDirection}
      layerClassName={layout.layerClassName}
      onClose={onClose}
      open={open}
    >
      <div className="grid grid-cols-1 gap-3">
        <div>
          <div className="text-base font-semibold">Quick settings</div>
          <div className="text-muted-foreground text-xs">Display, sound, and system</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <QuickSettingsThemeToggle />
          <QuickSettingsSystemToggle />
        </div>
        <QuickSettingsBatteryStatus />
        <QuickSettingsBrightnessControl />
        <QuickSettingsVolumeControl />
        <div className="flex justify-end">
          <QuickSettingsResetDesktop />
        </div>
      </div>
    </FlyoutPanel>
  )
}
