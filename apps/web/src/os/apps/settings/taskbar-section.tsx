import { changeTaskbarSettings, type TaskbarSettings, useTaskbarSettings } from '@atom63/os63'
import { useIsMobile } from '@atom63/os63/windowing'
import { Switch } from '@atom63/ui-react'
import { SettingsGroup, SettingsRow } from './settings-group'

interface TaskbarSwitch {
  description?: string
  key: keyof TaskbarSettings
  label: string
  /** Works on a phone too, whose taskbar has no search box and no widgets, and never hides. */
  onPhone?: boolean
}

const GROUPS: ReadonlyArray<{ switches: readonly TaskbarSwitch[]; title: string }> = [
  {
    switches: [
      { key: 'showsSearch', label: 'Search' },
      { key: 'showsTaskView', label: 'Task view', onPhone: true },
      { key: 'showsWidgets', label: 'Widgets' },
    ],
    title: 'Taskbar items',
  },
  {
    switches: [
      {
        description: 'Move the pointer to the bottom of the screen to show it.',
        key: 'autoHides',
        label: 'Automatically hide the taskbar',
      },
    ],
    title: 'Taskbar behaviors',
  },
]

/** What the taskbar shows and does, on the page Windows has for it. */
export function TaskbarSection() {
  const settings = useTaskbarSettings()
  const isPhone = useIsMobile()
  const groups = GROUPS.map(({ switches, title }) => ({
    switches: switches.filter(({ onPhone }) => onPhone || !isPhone),
    title,
  })).filter(({ switches }) => switches.length > 0)
  return groups.map(({ switches, title }) => (
    <SettingsGroup key={title} title={title}>
      {switches.map(({ description, key, label }) => (
        <SettingsRow description={description} key={key} label={label}>
          {({ controlId, descriptionId }) => (
            <Switch
              aria-describedby={descriptionId}
              checked={settings[key]}
              id={controlId}
              onCheckedChange={isOn => changeTaskbarSettings({ [key]: isOn })}
            />
          )}
        </SettingsRow>
      ))}
    </SettingsGroup>
  ))
}
