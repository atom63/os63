import { cn } from '../../../core/cn'
import type { ResizeDirection } from '../../core/window-behavior'

interface WindowResizeHandlesProps {
  isMobile?: boolean
  onResizeStart: (e: React.MouseEvent, direction: ResizeDirection) => void
  onTouchStart?: (e: React.TouchEvent, direction: ResizeDirection) => void
}

/** The handles reach 6px past the window edge, which makes them easier to grab. Corners sit on top. */
const HANDLES: Array<{ cursor: string; direction: ResizeDirection; position: string }> = [
  { direction: 'n', cursor: 'cursor-n-resize', position: 'inset-x-0 -top-1.5 h-3' },
  { direction: 'e', cursor: 'cursor-e-resize', position: 'inset-y-0 -right-1.5 w-3' },
  { direction: 's', cursor: 'cursor-s-resize', position: 'inset-x-0 -bottom-1.5 h-3' },
  { direction: 'w', cursor: 'cursor-w-resize', position: 'inset-y-0 -left-1.5 w-3' },
  { direction: 'nw', cursor: 'cursor-nw-resize', position: '-top-1.5 -left-1.5 size-5' },
  { direction: 'ne', cursor: 'cursor-ne-resize', position: '-top-1.5 -right-1.5 size-5' },
  { direction: 'sw', cursor: 'cursor-sw-resize', position: '-bottom-1.5 -left-1.5 size-5' },
  { direction: 'se', cursor: 'cursor-se-resize', position: '-right-1.5 -bottom-1.5 size-5' },
]

export function WindowResizeHandles({
  isMobile,
  onResizeStart,
  onTouchStart,
}: WindowResizeHandlesProps) {
  return HANDLES.map(({ cursor, direction, position }) => (
    <div
      aria-hidden
      className={cn('absolute', position, isMobile ? 'touch-none' : cursor)}
      key={direction}
      onMouseDown={e => onResizeStart(e, direction)}
      onTouchStart={e => onTouchStart?.(e, direction)}
    />
  ))
}
