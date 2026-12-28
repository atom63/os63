import { ScrollArea } from '@atom63/ui-react'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { WidgetColumn } from '../../../widgets'
import type { TaskbarPanelProps } from './types'

/** What the clock in the menu bar opens: the widgets, over the desktop at its end. */
export function MenuBarWidgetsPanel({ onClose, open }: TaskbarPanelProps) {
  return (
    <FlyoutPanel
      animation="slide"
      ariaLabel="Widgets"
      backdropLabel="Close widgets"
      chromeInset="menu-bar-top"
      className="size-full"
      contentClassName="mt-[calc(var(--os-menu-bar-height,30px)+0.75rem)] w-[min(25.5rem,100vw)] p-0"
      contentDataAttributes={{
        'data-taskbar-panel': 'widgets',
        'data-taskbar-panel-layout': 'menu-bar',
      }}
      contentSlot="os-menu-bar-widgets"
      direction="right"
      floating
      heightVariant="available"
      layerClassName="items-start justify-end"
      onClose={onClose}
      open={open}
    >
      <ScrollArea className="h-full" data-slot="os-menu-bar-widgets-list" showScrollbarOnHover>
        <div className="p-3 pt-1">
          <WidgetColumn />
        </div>
      </ScrollArea>
    </FlyoutPanel>
  )
}
