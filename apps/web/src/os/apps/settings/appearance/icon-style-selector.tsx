import { usePersonalizationStore } from '@/stores/personalization-store'
import { APP_ICON_ASSETS, type IconStyle, resolveIconSrc } from '@atom63/os63/theme-assets'
import { AppearanceSection, VisualChoiceControl } from '@atom63/ui-react/theme'

const ICON_STYLES: ReadonlyArray<{ id: IconStyle; name: string }> = [
  { id: 'vivid', name: 'Vivid' },
  { id: 'graphite', name: 'Graphite' },
]

const PREVIEW_APPS = ['finder', 'settings', 'notes', 'preview']

function IconStylePreview({ style }: { style: IconStyle }) {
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
            src={resolveIconSrc(asset, { size: 128, style })}
          />
        ) : null
      })}
    </span>
  )
}

/** Picks between the two sets of app icons. Only the realistic icon theme shows either. */
export function IconStyleSelector() {
  const iconTheme = usePersonalizationStore(state => state.iconTheme)
  const iconStyle = usePersonalizationStore(state => state.iconStyle)
  const setIconStyle = usePersonalizationStore(state => state.setIconStyle)

  if (iconTheme !== 'realistic') return null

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
