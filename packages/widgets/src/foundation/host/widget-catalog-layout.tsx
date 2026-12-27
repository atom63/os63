import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../utils'
import { WidgetHostDragHandle, WidgetHostDragPlaceholder } from './widget-host-chrome'
import { getWidgetHostCatalogDragHandleVisible } from './widget-host-utils'

export function WidgetCatalogGrid({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn('grid grid-flow-dense grid-cols-2 gap-2', className)}
      data-slot="os-widget-catalog"
    >
      {children}
    </div>
  )
}

export interface WidgetCatalogTileProps {
  children: ReactNode
  columnSpan: number
  dragHandleProps?: ButtonHTMLAttributes<HTMLButtonElement>
  gridColumnHeight: number
  gridColumnWidth: number
  isDragging?: boolean
  onTileRef?: (element: HTMLDivElement | null) => void
  options?: ReactNode
  testId?: string
  widgetId: string
  widgetName: string
}

export function WidgetCatalogTile({
  children,
  columnSpan,
  dragHandleProps,
  gridColumnHeight,
  gridColumnWidth,
  isDragging = false,
  onTileRef,
  options,
  testId,
  widgetId,
  widgetName,
}: WidgetCatalogTileProps) {
  return (
    <div
      className="group relative isolate overflow-visible"
      data-testid={testId ?? `catalog-entry-${widgetId}`}
      data-widget-id={widgetId}
      ref={onTileRef}
      style={{
        aspectRatio: `${gridColumnWidth} / ${gridColumnHeight}`,
        gridColumn: `span ${columnSpan} / span ${columnSpan}`,
      }}
    >
      {isDragging ? <WidgetHostDragPlaceholder name={widgetName} /> : null}
      {!isDragging ? <div className="absolute inset-0">{children}</div> : null}

      <WidgetHostDragHandle
        aria-label={`Reorder ${widgetName} widget`}
        visible={getWidgetHostCatalogDragHandleVisible(isDragging)}
        {...dragHandleProps}
      />

      {options}
    </div>
  )
}
