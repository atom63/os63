import { Icons } from '@atom63/icons/icons'
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@atom63/ui-react'
import { widgetUnitStyle } from '@atom63/ui-react/widgets'
import { widgetHostSizeMotionTransition } from '@atom63/ui-react/widgets/runtime'
import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { getWidgetById } from '../../../../widgets/registry'
import type { WidgetDefinition } from '../../../../widgets/types'
import { useWidgetEditing } from '../../widgets/editing'
import { WidgetHostPreview } from '../../widgets/runtime/host-preview'
import { getWidgetFrame, WIDGET_UNIT_PX } from '../../widgets/runtime/widget-frame'
import { WIDGET_SIZE_LABELS } from '../../widgets/sizes'
import type { WidgetSize } from '../types'

interface DesktopWidgetProps {
  /** Tells a screen reader that the keyboard moves the tile, and how. */
  dragAttributes?: Pick<DraggableAttributes, 'aria-describedby' | 'aria-roledescription'>
  dragListeners?: DraggableSyntheticListeners
  dragRef?: (element: HTMLElement | null) => void
  isDragging?: boolean
  /** Lets go of whatever else is chosen on the desktop. */
  onPress: () => void
  onRemove: () => void
  onResize: (size: WidgetSize) => void
  sizeVariant: WidgetSize
  widgetId: string
}

export function DesktopWidget({ widgetId, ...props }: DesktopWidgetProps) {
  const definition = getWidgetById(widgetId)

  if (!definition) {
    return (
      <div
        className="border-border bg-background text-muted-foreground flex size-full items-center justify-center rounded-lg border p-4"
        role="alert"
      >
        Widget not found: {widgetId}
      </div>
    )
  }

  return <Widget definition={definition} {...props} />
}

/** In a field that has the keyboard, a press and a move select text. */
const isTyping = (target: EventTarget) =>
  target instanceof Element &&
  target === document.activeElement &&
  target.matches('input, textarea, [contenteditable="true"]')

/** The whole tile drags. Its commands are in its menu, and a button takes it off while editing. */
function Widget({
  definition,
  dragAttributes,
  dragListeners,
  dragRef,
  isDragging = false,
  onPress,
  onRemove,
  onResize,
  sizeVariant,
}: Omit<DesktopWidgetProps, 'widgetId'> & { definition: WidgetDefinition }) {
  const reduceMotion = useReducedMotion()
  const { isEditing, start } = useWidgetEditing()
  const { id, name, supportedSizes } = definition
  const contentRef = useRef<HTMLDivElement>(null)

  // The press that starts a drag also gives the field under it the keyboard, and the next would select.
  useEffect(() => {
    const field = document.activeElement
    if (isDragging && field instanceof HTMLElement && contentRef.current?.contains(field)) {
      field.blur()
    }
  }, [isDragging])

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <motion.div
            {...dragAttributes}
            {...dragListeners}
            animate={getWidgetFrame(sizeVariant)}
            aria-label={`${name} widget`}
            className="outline-ring relative rounded-(--a63-widget-radius) outline-offset-2 focus-visible:outline-2"
            initial={false}
            onClick={event => {
              event.stopPropagation()
              onPress()
            }}
            onPointerDown={event => {
              if (!isTyping(event.target)) dragListeners?.onPointerDown?.(event)
            }}
            onTouchStart={event => {
              if (!isTyping(event.target)) dragListeners?.onTouchStart?.(event)
            }}
            ref={dragRef}
            role="group"
            // The keyboard picks it up here, and the menu key opens its menu.
            tabIndex={0}
            // The desktop cell is a known width, so the tile gives its bodies their unit without a container.
            style={widgetUnitStyle(WIDGET_UNIT_PX)}
            transition={reduceMotion ? { duration: 0 } : widgetHostSizeMotionTransition}
          />
        }
      >
        {/* Always the same element, so a widget keeps its state while it is dragged. */}
        <div
          className="data-dragging:shadow-elevation-4 duration-fast size-full rounded-(--a63-widget-radius) transition-shadow"
          data-dragging={isDragging ? '' : undefined}
          data-slot="os-desktop-widget"
          ref={contentRef}
        >
          <WidgetHostPreview size={sizeVariant} widgetDef={definition} widgetId={id} />
        </div>
        <AnimatePresence>
          {isEditing && !isDragging && (
            <motion.div
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -start-2 -top-2 z-10"
              exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.6 }}
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.6 }}
              transition={{ duration: 0.15 }}
            >
              <Button
                aria-label={`Remove ${name}`}
                onClick={event => {
                  event.stopPropagation()
                  onRemove()
                }}
                shape="round"
                size="icon-xs"
                variant="raised"
              >
                <Icons.minus aria-hidden />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-44">
        {supportedSizes.length > 1 && (
          <>
            <ContextMenuRadioGroup
              onValueChange={(size: WidgetSize) => onResize(size)}
              value={sizeVariant}
            >
              {supportedSizes.map(size => (
                <ContextMenuRadioItem closeOnClick key={size} value={size}>
                  {WIDGET_SIZE_LABELS[size]}
                </ContextMenuRadioItem>
              ))}
            </ContextMenuRadioGroup>
            <ContextMenuSeparator />
          </>
        )}
        <ContextMenuItem onClick={onRemove}>Remove Widget</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={start}>Edit Widgets…</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
