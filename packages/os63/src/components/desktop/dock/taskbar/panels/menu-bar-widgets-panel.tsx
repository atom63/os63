import { ScrollArea } from '@atom63/ui-react'
import { format } from 'date-fns'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { useWidgetDnd, WidgetCatalog } from '../../../widgets'
import type { TaskbarPanelProps } from './types'

/** The clock's panel in the menu bar: every widget, ready to drag to the desktop. */
export function MenuBarWidgetsPanel({ onClose, open }: TaskbarPanelProps) {
  const { isDragging } = useWidgetDnd()
  const headerDate = format(new Date(), 'EEEE, MMMM d')

  return (
    <FlyoutPanel
      animation="slide"
      ariaLabel="Widgets"
      backdropInert={isDragging}
      backdropLabel="Close widgets"
      chromeInset="menu-bar-top"
      className="size-full"
      contentClassName="me-4 mt-[calc(var(--os-menu-bar-height,30px)+0.75rem)] mb-[calc(var(--os-launcher-height,3rem)+0.75rem)] w-[min(24rem,calc(100vw-2rem))] overflow-hidden p-0 sm:me-3"
      contentDataAttributes={{
        'data-taskbar-panel': 'widgets',
        'data-taskbar-panel-layout': 'menu-bar',
      }}
      contentSlot="os-menu-bar-widgets"
      direction="right"
      heightVariant="available"
      layerClassName="items-start justify-end"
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
