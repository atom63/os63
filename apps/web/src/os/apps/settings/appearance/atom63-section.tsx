import { usePersonalizationStore } from '@/stores/personalization-store'
import { Button, DestinationLink } from '@atom63/ui-react'
import { AppearancePanel, type AppearanceSectionId } from '@atom63/ui-react/theme'
import { SettingsGroup, SettingsRow } from '../settings-group'
import { usePersonalizationController } from './use-personalization-controller'

const SECTIONS: readonly AppearanceSectionId[] = [
  'theme',
  'surface',
  'surfaceTint',
  'radius',
  'font',
  'iconTheme',
]

/** What the design system under the desktop can become. */
export function Atom63Section() {
  const controller = usePersonalizationController()
  const reset = usePersonalizationStore(state => state.reset)
  // The Windows look is not ready to be offered. Someone who has it can go back.
  const sections: readonly AppearanceSectionId[] =
    controller.state.os === 'windows' ? ['os', ...SECTIONS] : SECTIONS

  return (
    <>
      <p className="text-muted-foreground px-3 text-sm">
        Everything on this desktop is drawn with the{' '}
        <DestinationLink href="https://system.atom63.io" kind="external" variant="inline">
          Atom63 design system
        </DestinationLink>
        . These options change all of it at once.
      </p>
      <AppearancePanel controller={controller} sections={sections} />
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
