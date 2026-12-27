import { Icons } from '@atom63/icons/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { WidgetViewport } from '@atom63/ui-react/widgets'
import {
  shouldShowWidgetHostDesktopOptions,
  WidgetCatalogEmpty,
  WidgetCatalogGrid,
  WidgetCatalogTile,
  WidgetHostOptionsButton,
} from '@os63/widgets/host'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useDesktopItemsStore } from '../../../../stores/desktop-items-store'
import { getAllWidgets, isDesktopWidget } from '../../../../widgets/registry'
import type { WidgetDefinition } from '../../../../widgets/types'
import { getWidgetGridSize, type WidgetSize } from '../../items/types'
import { DesktopWidget } from '../../items/widgets/desktop-widget'
import type { CatalogDragData } from '../dnd/payload'
import { useWidgetDndOptional } from '../dnd/provider'
import { WidgetHostPreview } from '../runtime/host-preview'
import { catalogDropId } from './catalog-order'

const noop = () => {}

function CatalogDragOverlay({ size, widgetId }: { size: WidgetSize; widgetId: string }) {
  return (
    <div className="pointer-events-none opacity-100">
      <DesktopWidget
        isOverlay
        isSelected={false}
        onClick={noop}
        sizeVariant={size}
        widgetId={widgetId}
      />
    </div>
  )
}

function resolveCatalogSize(definition: WidgetDefinition): WidgetSize {
  const supportedSizes = definition.supportedSizes
  if (supportedSizes.includes(definition.defaultSize)) {
    return definition.defaultSize
  }
  return supportedSizes[0] ?? 'small'
}

function CatalogItem({ definition }: { definition: WidgetDefinition }) {
  const addWidgetInstance = useDesktopItemsStore(state => state.addWidgetInstance)
  const [menuOpen, setMenuOpen] = useState(false)
  const size = resolveCatalogSize(definition)
  const gridSize = getWidgetGridSize(size)
  const columnSpan = Math.min(2, Math.ceil(gridSize.width / 2))

  const dragData: CatalogDragData = { kind: 'catalog', widgetId: definition.id, size }
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: `catalog-${definition.id}`,
    data: dragData,
  })
  const { setNodeRef: setDropRef } = useDroppable({ id: catalogDropId(definition.id) })

  const dnd = useWidgetDndOptional()
  useEffect(() => {
    if (dnd && isDragging) {
      dnd.setOverlay(<CatalogDragOverlay size={size} widgetId={definition.id} />)
    }
  }, [dnd, isDragging, size, definition.id])

  function handleAddToDesktop() {
    const created = addWidgetInstance(definition.id, size, undefined, { requirePlacement: false })
    if (!created) {
      toast.error('Could not add widget')
    }
  }

  return (
    <WidgetCatalogTile
      columnSpan={columnSpan}
      dragHandleProps={{ ...listeners, ...attributes }}
      gridColumnHeight={gridSize.height}
      gridColumnWidth={gridSize.width}
      isDragging={isDragging}
      onTileRef={element => {
        setDragRef(element)
        setDropRef(element)
      }}
      options={
        shouldShowWidgetHostDesktopOptions({ isDragging }) ? (
          <DropdownMenu onOpenChange={setMenuOpen} open={menuOpen}>
            <DropdownMenuTrigger
              render={
                <WidgetHostOptionsButton
                  active={menuOpen}
                  aria-label={`${definition.name} widget options`}
                  className="z-10"
                />
              }
            />
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={handleAddToDesktop}>
                <Icons.plus aria-hidden className="size-4" />
                Add to desktop
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null
      }
      widgetId={definition.id}
      widgetName={definition.name}
    >
      <WidgetViewport className="size-full" size={size}>
        <WidgetHostPreview size={size} widgetDef={definition} widgetId={definition.id} />
      </WidgetViewport>
    </WidgetCatalogTile>
  )
}

export function WidgetCatalog() {
  const savedOrder = useDesktopItemsStore(state => state.widgetCatalogOrder)
  const entries = useMemo(() => {
    const all = getAllWidgets().filter(isDesktopWidget)
    const byId = new Map(all.map(w => [w.id, w]))
    const registryIds = all.map(w => w.id)
    const saved = savedOrder.filter(id => byId.has(id))
    const seen = new Set(saved)
    const orderedIds = [...saved, ...registryIds.filter(id => !seen.has(id))]
    return orderedIds.map(id => byId.get(id)).filter((w): w is WidgetDefinition => Boolean(w))
  }, [savedOrder])

  if (entries.length === 0) {
    return <WidgetCatalogEmpty />
  }

  return (
    <WidgetCatalogGrid>
      {entries.map(definition => (
        <CatalogItem definition={definition} key={definition.id} />
      ))}
    </WidgetCatalogGrid>
  )
}
