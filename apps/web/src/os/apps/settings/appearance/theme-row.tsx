import { isOsSystemId, type OsSystemId } from '@atom63/os63/windowing'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atom63/ui-react'
import { type PersonalizationController, THEME_OPTIONS } from '@atom63/ui-react/theme'
import { SettingsRow } from '../settings-group'

/**
 * The system's own look first, then the themes that go with either system. The other system's look
 * is left out: the system is chosen above, and macOS and Windows would stand on the page twice.
 */
const getThemesFor = (system: OsSystemId) =>
  [
    ...THEME_OPTIONS.filter(({ id }) => id === system),
    ...THEME_OPTIONS.filter(({ id }) => !isOsSystemId(id)),
  ].map(({ id, name }) => ({ label: name, value: id }))

/** Picks the theme from a pop-up menu, as System Settings does. */
export function ThemeRow({ controller }: { controller: PersonalizationController }) {
  const { os, theme } = controller.state
  const themes = getThemesFor(os)
  return (
    <SettingsRow label="Theme">
      {({ controlId }) => (
        <Select
          items={themes}
          onValueChange={picked => {
            if (picked) controller.setTheme(picked)
          }}
          value={theme}
        >
          <SelectTrigger id={controlId} size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {themes.map(({ label, value }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </SettingsRow>
  )
}
