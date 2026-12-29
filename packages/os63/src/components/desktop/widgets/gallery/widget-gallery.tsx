import {
  Button,
  Card,
  ScrollArea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@atom63/ui-react'
import { WidgetViewport, widgetUnitStyle } from '@atom63/ui-react/widgets'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { useEffect, useEffectEvent, useRef } from 'react'
import { toast } from 'sonner'
import { cn } from '../../../../core/cn'
import type { WidgetSize } from '../../../../core/desktop-item-types'
import { useDesktopItemsStore } from '../../../../stores/desktop-items-store'
import { getAllWidgets, isDesktopWidget } from '../../../../widgets/registry'
import type { WidgetDefinition } from '../../../../widgets/types'
import { FlyoutPanel } from '../../flyout-panel/flyout-panel'
import { useFocusWhileOpen } from '../../flyout-panel/use-focus-while-open'
import type { CatalogDragData } from '../dnd/payload'
import { useWidgetDnd } from '../dnd/provider'
import { useWidgetEditing } from '../editing'
import { WidgetHostPreview } from '../runtime/host-preview'
import { getWidgetFrame, WIDGET_UNIT_PX } from '../runtime/widget-frame'
import { WIDGET_SIZE_LABELS } from '../sizes'

/** Dropped here, a widget goes back instead of onto the desktop behind. */
export const WIDGET_GALLERY_DROP_ID = 'widget-gallery'

const PREVIEW_CLASS: Record<WidgetSize, string> = {
  small: 'size-21.5',
  medium: 'h-21.5 w-44',
  large: 'size-44',
}

/** The widget at its desktop size, under the pointer. */
function DraggedWidget({ definition, size }: { definition: WidgetDefinition; size: WidgetSize }) {
  return (
    <div
      className="shadow-elevation-4 pointer-events-none rounded-(--a63-widget-radius)"
      data-slot="os-widget-gallery-drag"
      // eslint-disable-next-line atom63/no-inline-style -- the desktop grid sets the size
      style={{ ...widgetUnitStyle(WIDGET_UNIT_PX), ...getWidgetFrame(size) }}
    >
      <WidgetHostPreview size={size} widgetDef={definition} widgetId={definition.id} />
    </div>
  )
}

function GalleryPreview({ definition, size }: { definition: WidgetDefinition; size: WidgetSize }) {
  const addWidgetInstance = useDesktopItemsStore(state => state.addWidgetInstance)
  const { setOverlay } = useWidgetDnd()
  const data: CatalogDragData = { kind: 'catalog', size, widgetId: definition.id }
  const { isDragging, listeners, setNodeRef } = useDraggable({
    data,
    id: `gallery-${definition.id}-${size}`,
  })

  useEffect(() => {
    if (isDragging) setOverlay(<DraggedWidget definition={definition} size={size} />)
  }, [definition, isDragging, setOverlay, size])

  const add = () => {
    if (!addWidgetInstance(definition.id, size)) toast.error('Not enough space to add widget')
  }

  return (
    <li className="gap-item flex flex-col items-center">
      <div
        className={cn(
          'duration-fast relative transition-[opacity,scale] active:scale-97 motion-reduce:transition-none',
          PREVIEW_CLASS[size],
          isDragging && 'opacity-40'
        )}
        ref={setNodeRef}
      >
        <div aria-hidden className="size-full" inert>
          <WidgetViewport className="size-full" size={size}>
            <WidgetHostPreview size={size} widgetDef={definition} widgetId={definition.id} />
          </WidgetViewport>
        </div>
        {/* Over the picture, which has buttons of its own. The keyboard adds; only a pointer drags. */}
        {/* eslint-disable-next-line atom63/no-raw-control -- an invisible cover, with no look to share with Button */}
        <button
          aria-label={`Add ${definition.name}, ${WIDGET_SIZE_LABELS[size]}`}
          className="outline-ring absolute inset-0 touch-none rounded-(--a63-widget-radius) outline-offset-2 focus-visible:outline-2"
          onClick={add}
          onPointerDown={listeners?.onPointerDown as React.PointerEventHandler | undefined}
          onTouchStart={listeners?.onTouchStart as React.TouchEventHandler | undefined}
          type="button"
        />
      </div>
      <span aria-hidden className="text-muted-foreground text-xs">
        {WIDGET_SIZE_LABELS[size]}
      </span>
    </li>
  )
}

function Gallery() {
  const { stop } = useWidgetEditing()
  const panelRef = useRef<HTMLDivElement>(null)
  const { setNodeRef } = useDroppable({ id: WIDGET_GALLERY_DROP_ID })
  const widgets = getAllWidgets().filter(isDesktopWidget)
  useFocusWhileOpen(panelRef)

  // Escape first lets go of a widget in the hand, which is over by the time the key gets here.
  const { isDragging } = useWidgetDnd()
  const wasDraggingRef = useRef(false)
  const noteDrag = useEffectEvent(() => {
    wasDraggingRef.current = isDragging
  })
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || wasDraggingRef.current) return
    // A menu closes first.
    if (document.activeElement?.closest('[role="menu"]')) return
    stop()
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event)
    const captureListener = () => noteDrag()
    window.addEventListener('keydown', captureListener, true)
    window.addEventListener('keydown', listener)
    return () => {
      window.removeEventListener('keydown', captureListener, true)
      window.removeEventListener('keydown', listener)
    }
  }, [])

  return (
    <Card padding="none" variant="glass">
      <div className="outline-none" ref={panelRef} tabIndex={-1}>
        <Tabs
          className="p-inset gap-section flex flex-row"
          defaultValue={widgets[0]?.id}
          orientation="vertical"
          ref={setNodeRef}
        >
          <div className="flex w-36 shrink-0 flex-col justify-between self-stretch">
            <TabsList aria-label="Widgets" className="w-full">
              {widgets.map(widget => (
                <TabsTrigger className="justify-start" key={widget.id} value={widget.id}>
                  {widget.name}
                </TabsTrigger>
              ))}
            </TabsList>
            <Button
              className="self-start"
              onClick={stop}
              shape="round"
              size="sm"
              variant="secondary"
            >
              Done
            </Button>
          </div>
          {widgets.map(widget => (
            <TabsContent
              className="gap-group flex min-w-0 flex-1 flex-col"
              key={widget.id}
              value={widget.id}
            >
              <div className="flex flex-col">
                <h2 className="text-base font-semibold">{widget.name}</h2>
                <p className="text-muted-foreground text-xs">{widget.description}</p>
              </div>
              <ScrollArea
                className="h-57"
                orientation="horizontal"
                scrollbarGutter
                showScrollbarOnHover
              >
                <ul className="gap-section flex h-54 items-end p-1">
                  {widget.supportedSizes.map(size => (
                    <GalleryPreview definition={widget} key={size} size={size} />
                  ))}
                </ul>
              </ScrollArea>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </Card>
  )
}

/** Every widget at each of its sizes: a click puts one on the desktop, a drag puts it where it is dropped. */
export function WidgetGallery() {
  const { isEditing, stop } = useWidgetEditing()
  return (
    <FlyoutPanel
      ariaLabel="Widget gallery"
      // The widgets on the desktop stay in reach.
      backdropInert
      backdropLabel="Close widget gallery"
      className="contents"
      // Card takes its width from around it: the menu, one widget at its three sizes, and the space between.
      contentClassName="w-184 max-w-full"
      contentSlot="os-widget-gallery"
      floating
      layerClassName="items-end justify-center pb-[var(--os-launcher-height,3rem)]"
      onClose={stop}
      open={isEditing}
    >
      <Gallery />
    </FlyoutPanel>
  )
}
