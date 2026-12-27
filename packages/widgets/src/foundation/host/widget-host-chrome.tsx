import { Icons } from '@atom63/icons/icons'
import type { ButtonHTMLAttributes, CSSProperties } from 'react'
import { WIDGET_CARD_SURFACE_CLASS } from '@atom63/ui-react/widgets/primitives'
import { cn } from '../../utils'
import { WidgetHostDragHandleBar, WidgetHostDragHandleBarPill } from './widget-host-drag-handle-bar'

/** Drag handle — tile hover, direct hover, or keyboard focus. */
export const WIDGET_HOST_CONTROLS_VISIBILITY_CLASS =
  'opacity-0 transition-opacity duration-normal group-hover:opacity-100 hover:opacity-100 focus-visible:opacity-100 [@media(any-hover:none)]:opacity-100'

/** Options button — reveals on hover/focus of the pill only (not whole-tile hover). */
export const WIDGET_HOST_OPTIONS_VISIBILITY_CLASS =
  'opacity-0 transition-opacity duration-normal hover:opacity-100 focus-visible:opacity-100 [@media(any-hover:none)]:opacity-100'

const WIDGET_HOST_CONTROL_MOTION_CLASS =
  'transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-normal'

const WIDGET_HOST_PRESS_CLASS =
  'active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100'

const WIDGET_HOST_OPTIONS_BUTTON_CLASS =
  'relative grid grid-cols-1 size-5 cursor-pointer place-items-center rounded-full border border-border/10 bg-popover/90 text-foreground/70 before:absolute before:top-1/2 before:left-1/2 before:size-10 before:-translate-x-1/2 before:-translate-y-1/2 hover:border-border/25 hover:bg-accent hover:text-foreground hover:shadow-elevation-1 active:bg-accent'

export const WIDGET_HOST_OPTIONS_PLACEMENT_CLASS = '!absolute top-1.5 right-1.5 z-10'

export function WidgetHostDragHandle({
  className,
  visible,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  /** When set, overrides group-hover visibility. */
  visible?: boolean
}) {
  return (
    <button
      className={cn(
        'group/handle absolute -top-2 left-1/2 z-10 -translate-x-1/2 before:absolute before:inset-x-0 before:top-1/2 before:min-h-10 before:-translate-y-1/2',
        'flex h-7 w-12 items-center justify-center rounded-full',
        'cursor-grab touch-none active:cursor-grabbing',
        WIDGET_HOST_CONTROL_MOTION_CLASS,
        WIDGET_HOST_PRESS_CLASS,
        'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid',
        visible === undefined
          ? WIDGET_HOST_CONTROLS_VISIBILITY_CLASS
          : cn(visible ? 'opacity-100' : 'opacity-0'),
        className
      )}
      data-slot="widget-host-drag-handle"
      type="button"
      {...props}
    >
      <WidgetHostDragHandleBarPill
        className={cn(
          'bg-foreground/30 group-hover/handle:bg-foreground/50 group-active/handle:bg-foreground/60 transition-colors'
        )}
      />
    </button>
  )
}

export function WidgetHostOptionsButton({
  active = false,
  className,
  visible,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean
  /** When set, overrides group-hover visibility. */
  visible?: boolean
}) {
  return (
    <button
      className={cn(
        WIDGET_HOST_OPTIONS_PLACEMENT_CLASS,
        WIDGET_HOST_OPTIONS_BUTTON_CLASS,
        WIDGET_HOST_CONTROL_MOTION_CLASS,
        WIDGET_HOST_PRESS_CLASS,
        'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid',
        visible === undefined
          ? WIDGET_HOST_OPTIONS_VISIBILITY_CLASS
          : cn(visible ? 'opacity-100' : 'opacity-0'),
        active && 'border-border/25 bg-accent text-foreground shadow-elevation-1 opacity-100',
        className
      )}
      data-slot="widget-host-options-button"
      type="button"
      {...props}
    >
      <Icons.moreHorizontal aria-hidden className="size-3" />
    </button>
  )
}

export function WidgetHostDragPlaceholder({
  className,
  name,
  style,
}: {
  className?: string
  name: string
  style?: CSSProperties
}) {
  return (
    <div
      className={cn('pointer-events-none absolute inset-0', WIDGET_CARD_SURFACE_CLASS, className)}
      data-slot="os-desktop-widget-drag-shell"
      style={style}
    >
      <WidgetHostDragHandleBar
        barClassName="bg-foreground/35"
        className="absolute -top-2 left-1/2 z-10 -translate-x-1/2"
      />
      <div className="grid size-full grid-cols-1 place-items-center p-4 text-center">
        <div className="grid grid-cols-1 justify-items-center gap-2">
          <Icons.widgetDuotone aria-hidden className="text-muted-foreground size-8" />
          <span className="text-foreground max-w-32 truncate text-sm font-medium">{name}</span>
        </div>
      </div>
    </div>
  )
}

export function WidgetCatalogEmpty({
  description = 'Register widgets in the host app to populate the catalog.',
  title = 'No widgets available',
}: {
  description?: string
  title?: string
}) {
  return (
    <div
      className="border-border/60 bg-card/65 grid min-h-36 grid-cols-1 place-items-center rounded-xl border p-6 text-center"
      data-slot="widget-catalog-empty"
    >
      <div className="grid grid-cols-1 justify-items-center gap-2">
        <Icons.widgetDuotone aria-hidden className="text-muted-foreground size-8" />
        <div className="text-sm font-medium">{title}</div>
        <p className="text-muted-foreground max-w-56 text-xs leading-relaxed">{description}</p>
      </div>
    </div>
  )
}

export function WidgetHostNotFound({ widgetId }: { widgetId: string }) {
  return (
    <div
      className="border-border bg-background text-muted-foreground flex size-full items-center justify-center rounded-lg border p-4"
      role="alert"
    >
      Widget not found: {widgetId}
    </div>
  )
}
