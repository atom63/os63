import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atom63/ui-react'
import {
  AppearancePanel,
  AppearanceSection as AppearanceGroup,
  BRAND_OPTIONS,
  SwatchTokenControl,
  TYPE_SCALE_OPTIONS,
} from '@atom63/ui-react/theme'
import { SettingsGroup, SettingsRow } from '../settings-group'
import { IconStyleSelector } from './icon-style-selector'
import { usePersonalizationController } from './use-personalization-controller'

const getAccent = (id: string) =>
  id === 'auto'
    ? 'linear-gradient(135deg, var(--a63-category-blue), var(--a63-category-pink), var(--a63-category-orange))'
    : `var(--a63-category-${id})`

const ACCENT_OPTIONS = BRAND_OPTIONS.map(option =>
  option.id === 'auto' ? { ...option, name: 'Match wallpaper' } : option
)

const TEXT_SIZES = TYPE_SCALE_OPTIONS.map(({ id, name }) => ({ label: name, value: id }))

/** What a Mac has on its Appearance page. The rest of the design system's options are under Atom63. */
export function AppearanceSection() {
  const controller = usePersonalizationController()
  const { brand, typeScale } = controller.state

  return (
    <>
      <AppearancePanel controller={controller} sections={['mode']} />
      <AppearanceGroup
        title="Accent color"
        value={ACCENT_OPTIONS.find(({ id }) => id === brand)?.name}
      >
        <SwatchTokenControl
          className="auto-cols-fr grid-flow-col"
          label="Accent color"
          onChange={controller.setBrand}
          options={ACCENT_OPTIONS}
          swatch={getAccent}
          value={brand}
        />
      </AppearanceGroup>
      <SettingsGroup>
        <SettingsRow label="Text size">
          {({ controlId }) => (
            <Select
              items={TEXT_SIZES}
              onValueChange={size => {
                if (size) controller.setTypeScale(size)
              }}
              value={typeScale}
            >
              <SelectTrigger id={controlId} size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEXT_SIZES.map(({ label, value }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </SettingsRow>
      </SettingsGroup>
      <IconStyleSelector />
    </>
  )
}
