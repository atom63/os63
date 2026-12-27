import { Skeleton } from '@atom63/ui-react'
import { wu, type WidgetSize } from '@atom63/ui-react/widgets'
import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
import { cn } from '../utils'
import type { SkeletonFace } from './faces'
import type { SkeletonShape } from './shapes'

/** The rim around the card face. Shapes are measured from the widget's edge but
 * drawn inside the face, which clips them the way it clips the content. */
const RIM = 5.5

/**
 * A widget's loading footprint: its own surface, with the loaded layout's main
 * blocks drawn where they will appear. Static, so a board of them does not
 * repaint every frame. Pass `label` when it stands for a data load a reader
 * should hear about; without one it is hidden from assistive tech.
 */
export function WidgetSkeleton({
  className,
  face,
  label,
  shapes,
  size,
}: {
  className?: string
  /** The loaded widget's face, from `getWidgetSkeletonFace`. */
  face?: SkeletonFace
  label?: string
  shapes: readonly SkeletonShape[]
  size: WidgetSize
}) {
  return (
    <WidgetSurface
      {...face?.attributes}
      aria-hidden={label ? undefined : true}
      className={cn('size-full', face?.className, className)}
      data-slot="widget-skeleton"
      role={label ? 'status' : undefined}
      size={size}
    >
      {label ? <span className="sr-only">{label}</span> : null}
      {shapes.map((shape, index) => {
        const style = {
          borderRadius: wu(shape.r),
          height: wu(shape.h),
          left: wu(shape.x - RIM),
          top: wu(shape.y - RIM),
          width: wu(shape.w),
        }
        return shape.surface === 'panel' ? (
          <div
            aria-hidden
            className="border-border/40 bg-background/95 shadow-elevation-1 absolute border"
            key={index}
            // eslint-disable-next-line atom63/no-inline-style -- each shape's place in the widget's design units
            style={style}
          />
        ) : (
          <Skeleton
            aria-hidden
            // eslint-disable-next-line atom63/no-reach-in-selector, atom63/no-component-override -- gap: Skeleton has no static variant (a board of shimmering cells repaints every frame) and no tone for a coloured face
            className={cn(
              'absolute [&::after]:hidden',
              shape.surface === 'on-panel'
                ? 'text-foreground bg-current opacity-15'
                : face?.tinted && 'bg-current opacity-15'
            )}
            key={index}
            // eslint-disable-next-line atom63/no-inline-style -- each shape's place in the widget's design units
            style={style}
          />
        )
      })}
    </WidgetSurface>
  )
}
