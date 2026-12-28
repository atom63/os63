/**
 * Desktop Items Layer
 * Container for all desktop items. The DndContext is hoisted into
 * WidgetDndProvider so the dock/catalog and desktop share a single context.
 */

import type { DragEndEvent, DragMoveEvent, DragStartEvent } from '@dnd-kit/core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../../core/cn'
import {
  DESKTOP_GRID,
  gridToPixel,
  isValidGridPosition,
  pixelToGrid,
} from '../../../core/constants/desktop-grid'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useOs63 } from '../../../provider'
import { useDesktopItemsStore } from '../../../stores/desktop-items-store'
import { useWindowManager } from '../../../windowing'
import { useWindowConstraintArea } from '../../../windowing/core/hooks/use-window-constraint-area'
import {
  isCatalogDragData,
  isInstanceDragData,
  moveBefore,
  parseCatalogDropId,
  useWidgetDnd,
} from '../widgets'
import { DesktopItem } from './desktop-item'
import { AppIcon, FileIcon, StackIcon } from './icons'
import type { DesktopItemPosition, DesktopItemSize, DesktopItem as DesktopItemType } from './types'
import {
  getItemSize,
  getWidgetGridSize,
  isAppItem,
  isFileItem,
  isStackItem,
  isWidgetItem,
} from './types'

interface DropPreview {
  isValid: boolean
  position: DesktopItemPosition
  size: DesktopItemSize
}

// Stable noop for DragOverlay preview items — prevents new function
// references on every onDragMove frame from breaking memo bail-outs.
const noop = () => {}

/** Overlay rendered for cloned icon and stack drags. Widgets move their mounted instance. */
function DesktopItemDragOverlay({ item }: { item: DesktopItemType }) {
  return (
    <div className="pointer-events-none opacity-100">
      {isAppItem(item) && (
        <AppIcon appId={item.appId} isDragging isSelected onClick={noop} onOpen={noop} />
      )}
      {isStackItem(item) && (
        <StackIcon
          isDragging
          isSelected
          label={item.label}
          onClick={noop}
          onOpen={noop}
          thumbnails={item.thumbnails}
        />
      )}
    </div>
  )
}

export function DesktopItemsLayer() {
  const { updateItemPosition, isPositionOccupied, clearSelection } = useDesktopItemsStore()
  const addWidgetInstance = useDesktopItemsStore(state => state.addWidgetInstance)
  const reorderCatalog = useDesktopItemsStore(state => state.reorderCatalog)
  const getOrderedCatalogIds = useDesktopItemsStore(state => state.getOrderedCatalogIds)
  const itemsMap = useDesktopItemsStore(state => state.items)
  const selectedItemId = useDesktopItemsStore(state => state.selectedItemId)
  const apps = useWindowManager(state => state.apps)
  const isMobile = useIsMobile()
  const { insets } = useWindowConstraintArea()

  const { setHandlers, setOverlay } = useWidgetDnd()
  const containerRef = useRef<HTMLDivElement>(null)

  const [dropPreview, setDropPreview] = useState<DropPreview | null>(null)

  // Filter items: exclude hidden items and widgets on mobile (accessible via drawer)
  const items = useMemo(() => {
    const allItems = Array.from(itemsMap.values())
    return allItems.filter(item => {
      // Always exclude hidden items
      if (item.hidden) return false
      if (item.type === 'file') return true
      // An icon of an app that is put away stays saved and shows again with the app
      if (item.type !== 'widget' && !apps.has(item.appId)) return false
      // On mobile, exclude widgets (they're in the drawer)
      if (isMobile && item.type === 'widget') return false
      return true
    })
  }, [apps, itemsMap, isMobile])

  // Translate an overlay rect (viewport coords) into a container-local grid cell.
  // Used for catalog drags, which carry no original grid position to offset from.
  const cellFromOverlayRect = useCallback(
    (rect: { left: number; top: number } | null | undefined) => {
      const container = containerRef.current
      if (!rect || !container) return null
      const bounds = container.getBoundingClientRect()
      return pixelToGrid(rect.left - bounds.left, rect.top - bounds.top)
    },
    []
  )

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const data = event.active.data.current
      if (isInstanceDragData(data)) {
        const item = data.item
        setOverlay(isWidgetItem(item) ? null : <DesktopItemDragOverlay item={item} />)
      }
    },
    [setOverlay]
  )

  const handleDragMove = useCallback(
    (event: DragMoveEvent) => {
      const data = event.active.data.current
      if (isInstanceDragData(data)) {
        const item = data.item
        const startPixelPos = gridToPixel(item.position.x, item.position.y)
        const newGridPos = pixelToGrid(
          startPixelPos.x + event.delta.x,
          startPixelPos.y + event.delta.y
        )
        const itemSize = getItemSize(item)
        setDropPreview({
          position: newGridPos,
          size: itemSize,
          isValid:
            isValidGridPosition(newGridPos.x, newGridPos.y) &&
            !isPositionOccupied(newGridPos, itemSize, item.id, { excludeWidgets: isMobile }),
        })
        return
      }
      if (isCatalogDragData(data)) {
        const overId = event.over ? String(event.over.id) : null
        if (parseCatalogDropId(overId ?? '')) {
          setDropPreview(null)
          return
        }
        const cell = cellFromOverlayRect(event.active.rect.current.translated)
        if (!cell) {
          setDropPreview(null)
          return
        }
        const itemSize = getWidgetGridSize(data.size)
        setDropPreview({
          position: cell,
          size: itemSize,
          isValid: isValidGridPosition(cell.x, cell.y) && !isPositionOccupied(cell, itemSize),
        })
      }
    },
    [isPositionOccupied, isMobile, cellFromOverlayRect]
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const data = event.active.data.current
      if (isInstanceDragData(data)) {
        const item = data.item
        const startPixelPos = gridToPixel(item.position.x, item.position.y)
        const newGridPos = pixelToGrid(
          startPixelPos.x + event.delta.x,
          startPixelPos.y + event.delta.y
        )
        const itemSize = getItemSize(item)
        if (
          isValidGridPosition(newGridPos.x, newGridPos.y) &&
          !isPositionOccupied(newGridPos, itemSize, item.id, { excludeWidgets: isMobile })
        ) {
          updateItemPosition(item.id, newGridPos)
        }
      } else if (isCatalogDragData(data)) {
        const overId = event.over ? String(event.over.id) : null
        const overTypeId = overId ? parseCatalogDropId(overId) : null
        if (overTypeId) {
          if (overTypeId !== data.widgetId) {
            reorderCatalog(moveBefore(getOrderedCatalogIds(), data.widgetId, overTypeId))
          }
        } else {
          const cell = cellFromOverlayRect(event.active.rect.current.translated)
          const itemSize = getWidgetGridSize(data.size)
          if (cell && isValidGridPosition(cell.x, cell.y) && !isPositionOccupied(cell, itemSize)) {
            addWidgetInstance(data.widgetId, data.size, cell)
          }
        }
      }
      setDropPreview(null)
    },
    [
      isPositionOccupied,
      isMobile,
      updateItemPosition,
      cellFromOverlayRect,
      addWidgetInstance,
      reorderCatalog,
      getOrderedCatalogIds,
    ]
  )

  const handleDragCancel = useCallback(() => {
    setDropPreview(null)
  }, [])

  // Register handlers with the hoisted DndContext.
  useEffect(() => {
    setHandlers({
      onDragStart: handleDragStart,
      onDragMove: handleDragMove,
      onDragEnd: handleDragEnd,
      onDragCancel: handleDragCancel,
    })
  }, [setHandlers, handleDragStart, handleDragMove, handleDragEnd, handleDragCancel])

  const handleDesktopClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
        clearSelection()
      }
    },
    [clearSelection]
  )

  // Files are dragged with the browser's own drag and drop, so they can go to and come from windows.
  const { desktopFiles } = useOs63()
  const files = useMemo(
    () => new Map((desktopFiles?.files ?? []).map(file => [file.id, file])),
    [desktopFiles?.files]
  )
  const placeFile = useDesktopItemsStore(state => state.placeFile)
  const syncFiles = useDesktopItemsStore(state => state.syncFiles)
  const selectItem = useDesktopItemsStore(state => state.selectItem)
  const focusDesktop = useWindowManager(state => state.focusDesktop)
  const draggedFile = useRef<{ grab: { x: number; y: number }; id: string } | null>(null)

  // A file that leaves the desktop takes its icon along, and then no drag end comes. The next drag
  // starts afresh, before the icon it starts on notes itself.
  useEffect(() => {
    const forget = () => {
      draggedFile.current = null
    }
    window.addEventListener('dragstart', forget, true)
    return () => window.removeEventListener('dragstart', forget, true)
  }, [])

  /** The cell a dropped file goes to: where its icon is, or the pointer for one from a window. */
  const getDropCell = (event: React.DragEvent) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    const half = DESKTOP_GRID.CELL_SIZE / 2
    const grab = draggedFile.current?.grab ?? { x: half, y: half }
    return pixelToGrid(event.clientX - bounds.left - grab.x, event.clientY - bounds.top - grab.y)
  }

  const handleFileDragOver = (event: React.DragEvent) => {
    // A folder on the desktop takes them.
    if (event.defaultPrevented) return
    const effect = desktopFiles?.getDropEffect(event, null)
    if (!effect && !draggedFile.current) return
    event.preventDefault()
    event.dataTransfer.dropEffect = effect ?? 'move'
  }

  const handleFileDrop = (event: React.DragEvent) => {
    if (!desktopFiles || event.defaultPrevented) return
    const cell = getDropCell(event)
    if (desktopFiles.getDropEffect(event, null)) {
      event.preventDefault()
      newFileCell.current = cell
      desktopFiles.onDrop(event, null)
      return
    }
    if (!draggedFile.current) return
    event.preventDefault()
    placeFile(draggedFile.current.id, cell)
  }

  // Runs before the desktop's own effect places the files that came some other way.
  const newFileCell = useRef<DesktopItemPosition | null>(null)
  useEffect(() => {
    if (!newFileCell.current || !desktopFiles) return
    syncFiles(
      desktopFiles.files.map(file => file.id),
      newFileCell.current
    )
    newFileCell.current = null
  }, [desktopFiles, syncFiles])

  // gridToPixel called once per dropPreview change instead of twice inline
  const dropPreviewStyle = useMemo(() => {
    if (!dropPreview) return null
    const { x, y } = gridToPixel(dropPreview.position.x, dropPreview.position.y)
    return {
      left: x,
      top: y,
      width:
        dropPreview.size.width * DESKTOP_GRID.CELL_SIZE +
        (dropPreview.size.width - 1) * DESKTOP_GRID.GAP,
      height:
        dropPreview.size.height * DESKTOP_GRID.CELL_SIZE +
        (dropPreview.size.height - 1) * DESKTOP_GRID.GAP,
    }
  }, [dropPreview])

  return (
    /* Desktop items container - excludes title bar and dock areas */
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus -- its options take the focus
    <div
      aria-label="Desktop items"
      className="duration-normal ease-emphasized pointer-events-auto absolute inset-x-0 transition-all motion-reduce:transition-none"
      onClick={handleDesktopClick}
      onKeyDown={e => {
        if (e.key === 'Escape') {
          clearSelection()
        }
      }}
      onDragOver={handleFileDragOver}
      onDrop={handleFileDrop}
      onMouseDown={event => {
        handleDesktopClick(event)
        // A drop that was called off in a dialog leaves no place for the next file.
        newFileCell.current = null
        // A press on a widget is for the widget; the desktop comes in front for its own items.
        if (event.target === event.currentTarget) focusDesktop()
      }}
      ref={containerRef}
      role="listbox"
      style={{
        top: insets.topInset,
        bottom: insets.bottomInset,
      }}
    >
      {/* Drop placement indicator */}
      {dropPreview && dropPreviewStyle && (
        <div
          className={cn(
            'duration-fast pointer-events-none absolute rounded-xl border-2 transition-all',
            dropPreview.isValid
              ? 'border-success/90 bg-success/25'
              : 'border-destructive/90 bg-destructive/25'
          )}
          style={dropPreviewStyle}
        />
      )}

      {items.map(item => {
        if (!isFileItem(item)) return <DesktopItem item={item} key={item.id} />
        const file = files.get(item.fileId)
        if (!file || !desktopFiles) return null
        const { x, y } = gridToPixel(item.position.x, item.position.y)
        return (
          // eslint-disable-next-line atom63/no-inline-style -- its cell on the grid
          <div className="absolute" key={item.id} style={{ left: x, top: y }}>
            <FileIcon
              config={desktopFiles}
              file={file}
              isSelected={selectedItemId === item.id}
              onDragEnd={() => {
                draggedFile.current = null
              }}
              onDragStart={event => {
                const box = event.currentTarget.getBoundingClientRect()
                draggedFile.current = {
                  grab: { x: event.clientX - box.left, y: event.clientY - box.top },
                  id: file.id,
                }
              }}
              onSelect={() => {
                selectItem(item.id)
                focusDesktop()
              }}
            />
          </div>
        )
      })}
    </div>
  )
}
