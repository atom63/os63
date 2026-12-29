import { usePersonalizationStore } from '@/stores/personalization-store'
import { Button, DestinationLink } from '@atom63/ui-react'
import { AppearancePanel, type AppearanceSectionId } from '@atom63/ui-react/theme'
import { SettingsGroup, SettingsRow } from '../settings-group'
import { ThemeRow } from './theme-row'
import { usePersonalizationController } from './use-personalization-controller'

const SECTIONS: readonly AppearanceSectionId[] = ['surface', 'surfaceTint', 'radius', 'font']

/** What the design system under the desktop can become. */
export function Atom63Section() {
  const controller = usePersonalizationController()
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
      {/* First, on a panel of its own: it changes the desktop around the page, and the theme with it. */}
      <div className="gap-group flex flex-col">
        <AppearancePanel controller={controller} sections={['os']} />
        <SettingsGroup>
          <ThemeRow controller={controller} />
        </SettingsGroup>
        <AppearancePanel controller={controller} sections={SECTIONS} />
      </div>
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
