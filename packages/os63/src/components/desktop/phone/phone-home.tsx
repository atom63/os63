import type { IconName } from '@atom63/icons/icons'
import { ScrollArea } from '@atom63/ui-react'
import { WidgetViewport } from '@atom63/ui-react/widgets'
import type { CSSProperties } from 'react'
import { useOs63 } from '../../../provider'
import { useDesktopItemsStore } from '../../../stores/desktop-items-store'
import { getWidgetById } from '../../../widgets/registry'
import { type AppDefinition, useWindowConstraintArea, useWindowManager } from '../../../windowing'
import { FileIcon } from '../items/icons'
import { AppPicture } from '../items/icons/app-picture'
import { IconBase } from '../items/icons/icon-base'
import { isFileItem } from '../items/types'
import { WidgetHostPreview } from '../widgets/runtime/host-preview'
import { WIDGET_COLUMN_CLASS } from '../widgets/sizes'
import { arrangeForPhone } from './arrange-for-phone'

const noop = () => {}

interface PhoneAppIconProps {
  app: AppDefinition
  isSelected: boolean
  name: string
  onSelect: () => void
}

function PhoneAppIcon({ app, isSelected, name, onSelect }: PhoneAppIconProps) {
  return (
    // eslint-disable-next-line atom63/no-raw-control -- an icon on the wallpaper; a Button is made for a label
    <button
      aria-selected={isSelected}
      className="focus-visible:outline-ring cursor-default rounded-lg focus-visible:outline-2 focus-visible:outline-solid"
      onClick={() => useWindowManager.getState().launchApp(app.id)}
      onFocus={onSelect}
      role="option"
      type="button"
    >
      <IconBase isSelected={isSelected} label={name}>
        <AppPicture appId={app.id} iconName={app.icon as IconName} plateClassName="rounded-lg" />
      </IconBase>
    </button>
  )
}

/**
 * The desktop of a phone: the person's own widgets in one column, then the files and apps they keep on
 * the desktop. One tap opens. Everything keeps its place for a larger screen.
 * What has the focus is selected and shows it, because the menus act on it.
 */
export function PhoneHome() {
  const { desktopFiles } = useOs63()
  const items = useDesktopItemsStore(state => state.items)
  const selectedItemId = useDesktopItemsStore(state => state.selectedItemId)
  const selectItem = useDesktopItemsStore(state => state.selectItem)
  const clearSelection = useDesktopItemsStore(state => state.clearSelection)
  const apps = useWindowManager(state => state.apps)
  const { insets } = useWindowConstraintArea()
  const { icons, widgets } = arrangeForPhone(items.values())
  const files = new Map(desktopFiles?.files.map(file => [file.id, file]))

  return (
    <ScrollArea
      aria-label="Home screen"
      className="pointer-events-auto absolute! inset-0"
      data-slot="phone-home"
      onKeyDown={event => {
        if (event.key === 'Escape') clearSelection()
      }}
      onPointerDown={event => {
        if (event.target instanceof Element && !event.target.closest('[role=option]')) {
          clearSelection()
        }
      }}
      orientation="vertical"
      role="region"
      // eslint-disable-next-line atom63/no-inline-style -- the menu bar and the Dock, measured
      style={
        {
          '--phone-home-end': `calc(${insets.bottomInset}px + var(--a63-spacing-group))`,
          '--phone-home-start': `calc(${insets.topInset}px + var(--a63-spacing-item))`,
        } as CSSProperties
      }
      // What takes the focus, such as the name of a new folder, scrolls clear of both.
      viewportClassName="overscroll-contain scroll-pt-(--phone-home-start) scroll-pb-(--phone-home-end)"
    >
      <div className="gap-group mx-auto flex w-full max-w-md flex-col px-4 pt-(--phone-home-start) pb-(--phone-home-end)">
        {widgets.length > 0 && (
          <div className="flex flex-wrap gap-2" data-slot="phone-home-widgets">
            {widgets.map(({ id, sizeVariant, widgetId }) => (
              <div className={WIDGET_COLUMN_CLASS[sizeVariant]} key={id}>
                <WidgetViewport className="size-full" size={sizeVariant}>
                  <WidgetHostPreview
                    size={sizeVariant}
                    widgetDef={getWidgetById(widgetId)}
                    widgetId={widgetId}
                  />
                </WidgetViewport>
              </div>
            ))}
          </div>
        )}
        <div
          aria-label="Desktop items"
          className="grid grid-cols-[repeat(auto-fill,minmax(--spacing(20),1fr))] justify-items-center gap-y-2"
          role="listbox"
        >
          {icons.map(item => {
            if (isFileItem(item)) {
              const file = files.get(item.fileId)
              if (!file || !desktopFiles) return null
              return (
                <FileIcon
                  config={desktopFiles}
                  file={file}
                  isSelected={selectedItemId === item.id}
                  key={item.id}
                  onDragEnd={noop}
                  onDragStart={noop}
                  onSelect={() => selectItem(item.id)}
                  opensOnPress
                />
              )
            }
            const app = apps.get(item.appId)
            return (
              app && (
                <PhoneAppIcon
                  app={app}
                  isSelected={selectedItemId === item.id}
                  key={item.id}
                  name={'label' in item ? item.label : app.name}
                  onSelect={() => selectItem(item.id)}
                />
              )
            )
          })}
        </div>
      </div>
    </ScrollArea>
  )
}
