import {
  changeDockSettings,
  DOCK_MAGNIFICATION_RANGE,
  DOCK_SIZE_RANGE,
  useDockSettings,
} from '@atom63/os63'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
} from '@atom63/ui-react'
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

const MINIMIZE_EFFECTS = [
  { label: 'Genie effect', value: 'genie' },
  { label: 'Scale effect', value: 'scale' },
] as const

const toNumber = (value: number | readonly number[]) =>
  typeof value === 'number' ? value : (value[0] ?? 0)

interface DockSliderProps {
  ends: [string, string]
  label: string
  onChange: (value: number) => void
  range: { max: number; min: number }
  value: number
}

function DockSlider({ ends, label, onChange, range, value }: DockSliderProps) {
  const [start, end] = ends
  return (
    <SettingsRow isWide label={label}>
      <div className="flex w-full flex-col @md:w-56">
        <Slider
          aria-label={label}
          getThumbAriaValueText={() => (value === range.min ? start : `${value} px`)}
          max={range.max}
          min={range.min}
          onValueChange={next => onChange(toNumber(next))}
          step={4}
          value={value}
        />
        <div aria-hidden className="flex justify-between text-xs">
          <span>{start}</span>
          <span>{end}</span>
        </div>
      </div>
    </SettingsRow>
  )
}

/** How the Dock looks and what it does, on the page a Mac has for it. */
export function DockSection() {
  const settings = useDockSettings()

  return (
    <>
      <SettingsGroup title="Dock">
        <DockSlider
          ends={['Small', 'Large']}
          label="Size"
          onChange={size => changeDockSettings({ size })}
          range={DOCK_SIZE_RANGE}
          value={settings.size}
        />
        <DockSlider
          ends={['Off', 'Large']}
          label="Magnification"
          onChange={magnification => changeDockSettings({ magnification })}
          range={DOCK_MAGNIFICATION_RANGE}
          value={settings.magnification}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          description="Hold Shift as you minimize to watch it in slow motion."
          label="Minimize windows using"
        >
          {({ controlId, descriptionId }) => (
            <Select
              items={MINIMIZE_EFFECTS}
              onValueChange={minimizeEffect => {
                if (minimizeEffect) changeDockSettings({ minimizeEffect })
              }}
              value={settings.minimizeEffect}
            >
              <SelectTrigger aria-describedby={descriptionId} id={controlId} size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MINIMIZE_EFFECTS.map(({ label, value }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </SettingsRow>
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
