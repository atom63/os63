import { useWindowConstraintArea } from '../../core/hooks/use-window-constraint-area'
import { calculateSnapBounds, type SnapDirection } from '../../core/window-behavior'
import { SNAP_PREVIEW_Z_INDEX } from '../../core/window-layers'

interface WindowSnapPreviewProps {
  show: SnapDirection | null
}

export function WindowSnapPreview({ show }: WindowSnapPreviewProps) {
  const area = useWindowConstraintArea()

  if (!show) {
    return null
  }

  const bounds = calculateSnapBounds(show, area)

  return (
    <div
      className="pointer-events-none absolute inset-0"
      data-slot="window-snap-preview"
      style={{ zIndex: SNAP_PREVIEW_Z_INDEX }}
    >
      <div
        className="border-primary bg-primary/20 duration-fast absolute rounded-lg border-2 transition-all"
        style={{
          left: bounds.position.x,
          top: bounds.position.y,
          width: bounds.size.width,
          height: bounds.size.height,
        }}
      />
    </div>
  )
}
