import { ScrollArea } from '@atom63/ui-react'
import { format } from 'date-fns'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { useWidgetDnd, WidgetCatalog } from '../../../widgets'
import { getLauncherFlyoutLayout } from './panel-layout'
import type { TaskbarPanelProps } from './types'

/** The clock's panel in the menu bar: every widget, ready to drag to the desktop. */
export function MenuBarWidgetsPanel({ onClose, open }: Omit<TaskbarPanelProps, 'anchor'>) {
  const layout = getLauncherFlyoutLayout('menu-bar')
  const { isDragging } = useWidgetDnd()
  const headerDate = format(new Date(), 'EEEE, MMMM d')

  return (
    <FlyoutPanel
      animation="slide"
      ariaLabel="Widgets"
      backdropInert={isDragging}
      backdropLabel="Close widgets"
      chromeInset={layout.chromeInset}
      className="size-full"
      contentClassName={layout.widgetsContentClassName}
      contentDataAttributes={{
        'data-taskbar-panel': 'widgets',
        'data-taskbar-panel-layout': 'menu-bar',
      }}
      contentSlot="os-menu-bar-widgets"
      direction="right"
      heightVariant="available"
      layerClassName={layout.layerClassName}
      onClose={onClose}
      open={open}
    >
      <ScrollArea className="h-full" data-slot="os-menu-bar-widgets-list" showScrollbarOnHover>
        <div className="p-4">
          <div className="mb-3">
            <div className="text-base font-semibold">Widgets</div>
            <div className="text-muted-foreground text-xs">{headerDate}</div>
          </div>
          <WidgetCatalog />
        </div>
      </ScrollArea>
    </FlyoutPanel>
  )
}
