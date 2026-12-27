import { ScrollArea } from '@atom63/ui-react'
import { cn } from '../../../../../core/cn'
import { useIsMobile } from '../../../../../core/hooks/use-mobile'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { useWidgetDnd, WidgetCatalog } from '../../../widgets'
import type { TaskbarPanelProps } from './types'

const TASKBAR_PANEL_BOTTOM_OFFSET = 'mb-[calc(var(--os-launcher-height,3rem)+0.75rem)]' as const

export function TaskbarWidgetsPanel({ onClose, open }: TaskbarPanelProps) {
  const isMobile = useIsMobile()
  const { isDragging } = useWidgetDnd()

  return (
    <FlyoutPanel
      ariaLabel="Widgets"
      backdropInert={isDragging}
      backdropLabel="Close widgets"
      className="size-full"
      contentClassName={cn(
        TASKBAR_PANEL_BOTTOM_OFFSET,
        'overflow-hidden p-0',
        isMobile ? 'w-[calc(100vw-2rem)]' : 'ms-3 w-[min(24rem,calc(100vw-2rem))]'
      )}
      contentDataAttributes={{
        'data-taskbar-panel': 'widgets',
        'data-taskbar-panel-layout': isMobile ? 'mobile' : 'desktop',
      }}
      contentSlot="os-widget-panel"
      direction={isMobile ? 'bottom' : 'left'}
      heightVariant="available"
      layerClassName={isMobile ? 'items-end justify-center' : 'items-end justify-start'}
      onClose={onClose}
      open={open}
    >
      <div className="flex h-full min-h-0 flex-col gap-4">
        <div className="p-4 pb-0 text-base font-semibold">Widgets</div>
        <ScrollArea className="h-0 flex-1" showScrollbarOnHover>
          <div className="p-4 pt-0">
            <WidgetCatalog />
          </div>
        </ScrollArea>
      </div>
    </FlyoutPanel>
  )
}
