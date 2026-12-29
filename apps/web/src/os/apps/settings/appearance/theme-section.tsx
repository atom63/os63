import { isOsSystemId } from '@atom63/os63/windowing'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atom63/ui-react'
import {
  AppearanceSection as AppearanceGroup,
  type PersonalizationController,
  THEME_OPTIONS,
} from '@atom63/ui-react/theme'

/** The system's own look, under one name that reads the same on both. */
const MATCH_SYSTEM = 'system' as const

/** The same list on either system: what the desktop is drawn in does not depend on how it works. */
const THEMES = [
  { label: 'Match system', value: MATCH_SYSTEM },
  ...THEME_OPTIONS.filter(({ id }) => !isOsSystemId(id)).map(({ id, name }) => ({
    label: name,
    value: id,
  })),
]

/** Picks the theme from a pop-up menu, at the end of the title line, where the other options say their value. */
export function ThemeSection({ controller }: { controller: PersonalizationController }) {
  const { os, theme } = controller.state
  return (
    <AppearanceGroup
      title="Theme"
      value={
        <Select
          items={THEMES}
          onValueChange={picked => {
            if (picked) controller.setTheme(picked === MATCH_SYSTEM ? os : picked)
          }}
          value={isOsSystemId(theme) ? MATCH_SYSTEM : theme}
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
