import { cn } from '../../utils'

/** Shared hit target geometry for live and ghost drag handles. */
export const WIDGET_HOST_DRAG_HANDLE_HIT_CLASS = 'flex h-7 w-12 items-center justify-center'

/** Shared pill geometry for live and ghost drag handles. */
export const WIDGET_HOST_DRAG_HANDLE_BAR_CLASS = 'h-1 w-8 rounded-full'

export function WidgetHostDragHandleBarPill({ className }: { className?: string }) {
  return <div className={cn(WIDGET_HOST_DRAG_HANDLE_BAR_CLASS, className)} />
}

export function WidgetHostDragHandleBar({
  barClassName,
  className,
}: {
  barClassName?: string
  className?: string
}) {
  return (
    <div
      className={cn(WIDGET_HOST_DRAG_HANDLE_HIT_CLASS, className)}
      data-slot="widget-host-drag-handle-bar"
    >
      <WidgetHostDragHandleBarPill className={barClassName} />
    </div>
  )
}
