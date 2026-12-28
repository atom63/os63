import {
  DndContext,
  type DragCancelEvent,
  type DragEndEvent,
  type DragMoveEvent,
  DragOverlay,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react'
import { DESKTOP_GRID } from '../../../../core/constants/desktop-grid'

interface WidgetDndHandlers {
  onDragStart?: (event: DragStartEvent) => void
  onDragMove?: (event: DragMoveEvent) => void
  onDragEnd?: (event: DragEndEvent) => void
  onDragCancel?: (event: DragCancelEvent) => void
}

interface WidgetDndContextValue {
  setHandlers: (handlers: WidgetDndHandlers) => void
  isDragging: boolean
  setOverlay: (node: ReactNode | null) => void
}

const WidgetDndContext = createContext<WidgetDndContextValue | null>(null)

export function useWidgetDnd(): WidgetDndContextValue {
  const value = useContext(WidgetDndContext)
  if (!value) {
    throw new Error('useWidgetDnd must be used within WidgetDndProvider')
  }
  return value
}

const GRID_STEP = DESKTOP_GRID.CELL_SIZE + DESKTOP_GRID.GAP
const ARROWS: Record<string, { x: number; y: number }> = {
  ArrowDown: { x: 0, y: GRID_STEP },
  ArrowLeft: { x: -GRID_STEP, y: 0 },
  ArrowRight: { x: GRID_STEP, y: 0 },
  ArrowUp: { x: 0, y: -GRID_STEP },
}

/** An arrow key moves what the keyboard holds by one cell. */
export const moveByCell: KeyboardCoordinateGetter = (event, { currentCoordinates }) => {
  const step = ARROWS[event.code]
  if (!step) return undefined
  event.preventDefault()
  return { x: currentCoordinates.x + step.x, y: currentCoordinates.y + step.y }
}

export function WidgetDndProvider({ children }: { children: ReactNode }) {
  const [handlers, setHandlers] = useState<WidgetDndHandlers>({})
  const [overlay, setOverlay] = useState<ReactNode | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: moveByCell })
  )

  const value = useMemo<WidgetDndContextValue>(
    () => ({ setHandlers, setOverlay, isDragging }),
    [isDragging]
  )

  return (
    <WidgetDndContext.Provider value={value}>
      <DndContext
        collisionDetection={pointerWithin}
        onDragCancel={event => {
          setIsDragging(false)
          setOverlay(null)
          handlers.onDragCancel?.(event)
        }}
        onDragEnd={event => {
          setIsDragging(false)
          setOverlay(null)
          handlers.onDragEnd?.(event)
        }}
        onDragMove={event => handlers.onDragMove?.(event)}
        onDragStart={event => {
          setIsDragging(true)
          handlers.onDragStart?.(event)
        }}
        sensors={sensors}
      >
        {children}
        <DragOverlay>{overlay}</DragOverlay>
      </DndContext>
    </WidgetDndContext.Provider>
  )
}
