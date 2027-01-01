import { isOsSystemId } from '@atom63/os63/windowing'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atom63/ui-react'
import {
  AppearanceSection as AppearanceGroup,
  type PersonalizationController,
  THEME_CHOICES,
} from '@atom63/ui-react/theme'

/** The same list on either system: what the desktop is drawn in does not depend on how it works. */
const THEMES = THEME_CHOICES.map(({ id, name }) => ({ label: name, value: id }))

/** Picks the theme from a pop-up menu, at the end of the title line, where the other options say their value. */
export function ThemeSection({ controller }: { controller: PersonalizationController }) {
  const { theme } = controller.state
  return (
    <AppearanceGroup
      title="Theme"
      value={
        <Select
          items={THEMES}
          onValueChange={picked => {
            if (picked) controller.setTheme(picked)
          }}
          value={isOsSystemId(theme) ? 'system' : theme}
        >
          <SelectTrigger aria-label="Theme" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {THEMES.map(({ label, value }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {null}
    </AppearanceGroup>
  )
}
