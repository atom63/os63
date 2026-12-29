import {
  changeDockSettings,
  DOCK_MAGNIFICATION_RANGE,
  DOCK_SIZE_RANGE,
  useDockSettings,
} from '@atom63/os63'
import { Switch } from '@atom63/ui-react'
import { SliderRow } from './settings-controls'
import { SettingsGroup, SettingsRow } from './settings-group'

const SWITCHES = [
  {
    key: 'minimizesIntoAppIcon',
    label: 'Minimize windows into application icon',
  },
  {
    description: 'Move the pointer to the bottom of the screen to show it.',
    key: 'autoHides',
    label: 'Automatically hide and show the Dock',
  },
  { key: 'animatesOpening', label: 'Animate opening applications' },
  { key: 'showsIndicators', label: 'Show indicators for open applications' },
] as const

/** How the Dock looks and what it does, on the page a Mac has for it. */
export function DockSection() {
  const settings = useDockSettings()

  return (
    <>
      <SettingsGroup title="Dock">
        <SliderRow
          ends={['Small', 'Large']}
          label="Size"
          onChange={size => changeDockSettings({ size })}
          range={DOCK_SIZE_RANGE}
          step={4}
          unit=" px"
          value={settings.size}
        />
        <SliderRow
          ends={['Off', 'Large']}
          label="Magnification"
          onChange={magnification => changeDockSettings({ magnification })}
          range={DOCK_MAGNIFICATION_RANGE}
          step={4}
          unit=" px"
          value={settings.magnification}
        />
      </SettingsGroup>
      <SettingsGroup>
        {SWITCHES.map(({ key, label, ...rest }) => (
          <SettingsRow
            description={'description' in rest ? rest.description : undefined}
            key={key}
            label={label}
          >
            {({ controlId, descriptionId }) => (
              <Switch
                aria-describedby={descriptionId}
                checked={settings[key]}
                id={controlId}
                onCheckedChange={isOn => changeDockSettings({ [key]: isOn })}
              />
            )}
          </SettingsRow>
        ))}
      </SettingsGroup>
    </>
  )
}
