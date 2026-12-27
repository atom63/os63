import { ScrollArea } from '@atom63/ui-react'
import { format } from 'date-fns'
import { useEffect } from 'react'
import { useOs63 } from '../../../../../provider'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { useWidgetDnd, WidgetCatalog } from '../../../widgets'
import { NotificationItem } from './notification-item'
import { getLauncherFlyoutLayout } from './panel-layout'
import type { TaskbarPanelProps } from './types'

function NotificationFeedSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-2" data-slot="os-notification-feed-loading">
      <div className="border-border/60 bg-card/80 rounded-lg border p-3">
        <div className="bg-muted h-4 w-24 animate-pulse rounded" />
        <div className="bg-muted/80 mt-2 h-3 w-full animate-pulse rounded" />
        <div className="bg-muted/70 mt-2 h-3 w-28 animate-pulse rounded" />
      </div>
    </div>
  )
}

function NotificationFeedSection() {
  const { notificationFeed } = useOs63()
  const items = notificationFeed?.items ?? []
  const isLoading = notificationFeed?.isLoading ?? false
  const error = notificationFeed?.error ?? null
  if (isLoading) {
    return <NotificationFeedSkeleton />
  }

  if (error) {
    return (
      <div
        className="border-border/60 bg-card/80 rounded-lg border p-3 text-sm"
        data-slot="os-notification-feed-error"
      >
        <div className="font-medium">Couldn’t load notifications</div>
        <div className="text-muted-foreground mt-1 text-xs">{error}</div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="text-muted-foreground py-2 text-sm" data-slot="os-notification-feed-empty">
        No notifications
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-2" data-slot="os-notification-feed">
      {items.map(item => (
        <NotificationItem item={item} key={item.id} />
      ))}
    </div>
  )
}

export function NotificationCenterPanel({ anchor = 'taskbar', onClose, open }: TaskbarPanelProps) {
  const layout = getLauncherFlyoutLayout(anchor)
  const { notificationFeed } = useOs63()
  const { isDragging } = useWidgetDnd()
  const headerDate = format(new Date(), 'EEEE, MMMM d')
  const isMenuBarAnchor = anchor === 'menu-bar'

  useEffect(() => {
    if (!open) return
    notificationFeed?.refetch?.()
  }, [notificationFeed?.refetch, open])

  return (
    <FlyoutPanel
      animation="slide"
      ariaLabel="Notification center"
      backdropInert={isDragging}
      backdropLabel="Close notification center"
      chromeInset={layout.chromeInset}
      className="size-full"
      contentClassName={layout.notificationContentClassName}
      contentDataAttributes={{
        'data-taskbar-panel': 'notifications',
        'data-taskbar-panel-layout': isMenuBarAnchor ? 'menu-bar-combined' : 'desktop',
      }}
      contentSlot="os-notification-center"
      direction="right"
      heightVariant="available"
      layerClassName={layout.layerClassName}
      onClose={onClose}
      open={open}
    >
      {isMenuBarAnchor ? (
        <div className="flex h-full min-h-0 flex-col">
          <div className="shrink-0 p-4 pb-0">
            <div className="grid grid-cols-1 gap-3">
              <div>
                <div className="text-base font-semibold">Notifications</div>
                <div className="text-muted-foreground text-xs">{headerDate}</div>
              </div>
              <NotificationFeedSection />
            </div>
          </div>

          <ScrollArea
            className="h-0 flex-1"
            data-slot="os-notification-center-widgets"
            showScrollbarOnHover
          >
            <div className="p-4 pt-6">
              <div className="mb-3 text-base font-semibold">Widgets</div>
              <WidgetCatalog />
            </div>
          </ScrollArea>
        </div>
      ) : (
        <div className="flex h-full min-h-0 flex-col gap-4">
          <div className="shrink-0 p-4 pb-0">
            <div>
              <div className="text-base font-semibold">Notifications</div>
              <div className="text-muted-foreground text-xs">{headerDate}</div>
            </div>
          </div>
          <ScrollArea className="h-0 flex-1" showScrollbarOnHover>
            <div className="p-4 pt-0">
              <NotificationFeedSection />
            </div>
          </ScrollArea>
        </div>
      )}
    </FlyoutPanel>
  )
}
