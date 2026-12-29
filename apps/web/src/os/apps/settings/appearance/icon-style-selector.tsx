import { usePersonalizationStore } from '@/stores/personalization-store'
import { APP_ICON_ASSETS, type IconStyle, resolveIconSrc } from '@atom63/os63/theme-assets'
import { AppearanceSection, VisualChoiceControl } from '@atom63/ui-react/theme'

const ICON_STYLES: ReadonlyArray<{ id: IconStyle; name: string }> = [
  { id: 'vivid', name: 'Vivid' },
  { id: 'graphite', name: 'Graphite' },
]

const PREVIEW_APPS = ['finder', 'settings', 'notes', 'preview']

function IconStylePreview({ style }: { style: IconStyle }) {
  const system = usePersonalizationStore(state => state.osSystem)
  return (
    <span className="flex gap-1">
      {PREVIEW_APPS.map(appId => {
        const asset = APP_ICON_ASSETS[appId]
        return asset ? (
          <img
            alt=""
            className="size-7"
            draggable={false}
            key={appId}
            src={resolveIconSrc(asset, { size: 128, style, system })}
          />
        ) : null
      })}
    </span>
  )
}

/** Picks between the two sets of app icons. */
export function IconStyleSelector() {
  const iconStyle = usePersonalizationStore(state => state.iconStyle)
  const setIconStyle = usePersonalizationStore(state => state.setIconStyle)

  return (
    <AppearanceSection title="Icon style">
      <VisualChoiceControl
        // Two styles fill the row; the control itself starts at three columns.
        className="grid-cols-2!"
        columns={3}
        label="Icon style"
        onChange={setIconStyle}
        options={ICON_STYLES.map(({ id, name }) => ({
          id,
          name,
          renderVisual: () => <IconStylePreview style={id} />,
        }))}
        value={iconStyle}
      />
    </AppearanceSection>
  )
}
