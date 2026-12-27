import {
  DndContext,
  type DragCancelEvent,
  type DragEndEvent,
  type DragMoveEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react'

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

// Non-throwing variant: catalog renders without a provider only under test.
export function useWidgetDndOptional(): WidgetDndContextValue | null {
  return useContext(WidgetDndContext)
}

export function WidgetDndProvider({ children }: { children: ReactNode }) {
  const [handlers, setHandlers] = useState<WidgetDndHandlers>({})
  const [overlay, setOverlay] = useState<ReactNode | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor)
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
