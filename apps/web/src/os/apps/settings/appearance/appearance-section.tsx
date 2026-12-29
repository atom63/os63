import {
  AppearancePanel,
  AppearanceSection as AppearanceGroup,
  BRAND_OPTIONS,
  SwatchTokenControl,
  TYPE_SCALE_OPTIONS,
  type TypeScale,
  VisualChoiceControl,
} from '@atom63/ui-react/theme'
import { IconStyleSelector } from './icon-style-selector'
import { usePersonalizationController } from './use-personalization-controller'

const getAccent = (id: string) =>
  id === 'auto'
    ? 'linear-gradient(135deg, var(--a63-category-blue), var(--a63-category-pink), var(--a63-category-orange))'
    : `var(--a63-category-${id})`

const TEXT_SIZE_PREVIEWS: Record<TypeScale, string> = {
  comfortable: 'text-lg',
  compact: 'text-sm',
  large: 'text-xl',
  normal: 'text-base',
}

/** What a Mac has on its Appearance page. The rest of the design system's options are under Atom63. */
export function AppearanceSection() {
  const controller = usePersonalizationController()
  const { brand, typeScale } = controller.state

  return (
    <>
      <AppearancePanel controller={controller} sections={['mode']} />
      <AppearanceGroup
        title="Accent color"
        value={BRAND_OPTIONS.find(({ id }) => id === brand)?.name}
      >
        <SwatchTokenControl
          className="auto-cols-fr grid-flow-col"
          label="Accent color"
          onChange={controller.setBrand}
          options={BRAND_OPTIONS}
          swatch={getAccent}
          value={brand}
        />
      </AppearanceGroup>
      <AppearanceGroup
        title="Text size"
        value={TYPE_SCALE_OPTIONS.find(({ id }) => id === typeScale)?.name}
      >
        <VisualChoiceControl
          columns={4}
          hideLabels
          label="Text size"
          onChange={controller.setTypeScale}
          options={TYPE_SCALE_OPTIONS.map(({ id, name }) => ({
            id,
            name,
            renderVisual: () => (
              <span aria-hidden className={TEXT_SIZE_PREVIEWS[id]}>
                Aa
              </span>
            ),
          }))}
          value={typeScale}
        />
      </AppearanceGroup>
      <IconStyleSelector />
    </>
  )
}
