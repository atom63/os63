import { Icons } from '@atom63/icons/icons'
import { cn } from '../../../../../core/cn'
import type { NotificationFeedItem } from './notification-types'

const NOTIFICATION_ITEM_SURFACE_CLASS =
  'rounded-lg border border-border/60 bg-card/80 p-3 text-sm transition hover:bg-card'

function NotificationItemContent({ item }: { item: NotificationFeedItem }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icons.bell aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="font-medium">{item.title}</div>
        <div className="text-muted-foreground mt-1 text-xs">{item.body}</div>
        {item.meta ? (
          <div className="text-muted-foreground/80 mt-1 text-xs">{item.meta}</div>
        ) : null}
      </div>
    </div>
  )
}

export function NotificationItem({
  className,
  item,
}: {
  className?: string
  item: NotificationFeedItem
}) {
  if (item.href) {
    return (
      <a
        className={cn(NOTIFICATION_ITEM_SURFACE_CLASS, 'block', className)}
        data-slot="os-notification-item"
        href={item.href}
        rel="noopener noreferrer"
        target="_blank"
      >
        <NotificationItemContent item={item} />
      </a>
    )
  }

  return (
    <div
      className={cn(NOTIFICATION_ITEM_SURFACE_CLASS, className)}
      data-slot="os-notification-item"
    >
      <NotificationItemContent item={item} />
    </div>
  )
}
