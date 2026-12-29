import { usePersonalizationStore } from '@/stores/personalization-store'
import { isOsSystemId } from '@atom63/os63/windowing'
import { Button, DestinationLink } from '@atom63/ui-react'
import {
  FONT_OPTIONS,
  OS_OPTIONS,
  RADIUS_OPTIONS,
  SURFACE_OPTIONS,
  THEME_OPTIONS,
} from '@atom63/ui-react/theme'
import { SelectRow, SliderRow } from '../settings-controls'
import { SettingsGroup, SettingsRow } from '../settings-group'
import { usePersonalizationController } from './use-personalization-controller'

const SURFACE_TINT_RANGE = { max: 100, min: 0 }

/** The system's own look, under one name that reads the same on both. */
const MATCH_SYSTEM = 'system' as const

/** The same list on either system: what the desktop is drawn in does not depend on how it works. */
const THEMES = [
  { id: MATCH_SYSTEM, name: 'Match system' },
  ...THEME_OPTIONS.filter(({ id }) => !isOsSystemId(id)),
]

/** What the design system under the desktop can become. */
export function Atom63Section() {
  const controller = usePersonalizationController()
  const { font, os, radius, surface, surfaceTint, theme } = controller.state
  const reset = usePersonalizationStore(state => state.reset)

  return (
    <>
      <p className="text-muted-foreground px-3 text-sm">
        Everything on this desktop is drawn with the{' '}
        <DestinationLink href="https://system.atom63.io" kind="external" variant="inline">
          Atom63 design system
        </DestinationLink>
        . These options change all of it at once.
      </p>
      <SettingsGroup>
        <SelectRow
          description="How it works."
          label="System"
          onChange={controller.setOs}
          options={OS_OPTIONS}
          value={os}
        />
        <SelectRow
          description="What it looks like."
          label="Theme"
          onChange={id => controller.setTheme(id === MATCH_SYSTEM ? os : id)}
          options={THEMES}
          value={isOsSystemId(theme) ? MATCH_SYSTEM : theme}
        />
      </SettingsGroup>
      <SettingsGroup>
        <SelectRow
          label="Surface"
          onChange={controller.setSurface}
          options={SURFACE_OPTIONS}
          value={surface}
        />
        <SliderRow
          ends={['Off', 'Full']}
          label="Surface tint"
          onChange={controller.setSurfaceTint}
          range={SURFACE_TINT_RANGE}
          unit="%"
          value={surfaceTint}
        />
        <SelectRow
          label="Radius"
          onChange={controller.setRadius}
          options={RADIUS_OPTIONS}
          value={radius}
        />
        <SelectRow label="Font" onChange={controller.setFont} options={FONT_OPTIONS} value={font} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          description="Colors, text, icons, wallpaper and the options here. Edit > Undo brings yours back."
          label="Default appearance"
        >
          <Button onClick={reset} size="sm" type="button">
            Reset
          </Button>
        </SettingsRow>
      </SettingsGroup>
    </>
  )
}
