import { cn } from '../utils'

/**
 * The clock's own ground, dark in both modes, so a day dial (white) and a night dial (black) both
 * stand out on it.
 */
export const CLOCK_FACE_CLASS = cn(
  'before:hidden',
  'bg-[color-mix(in_oklch,var(--a63-media-stage)_78%,var(--a63-on-media-foreground))]',
  'text-[color:var(--a63-on-media-foreground)]'
)
