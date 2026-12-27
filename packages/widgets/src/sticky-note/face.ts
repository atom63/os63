import { cn } from '../utils'

/**
 * Paper face only — outer chrome comes from WidgetHostedShell / WidgetSurface.
 * `before:hidden` suppresses the frosted overlay material so the yellow fill
 * is the second layer inside the shared rim. The sheet is paper, so it keeps one
 * colour in light and dark.
 */
export const STICKY_NOTE_FACE_CLASS = cn(
  'before:hidden',
  'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-yellow)_35%,var(--a63-paper))] via-[color-mix(in_oklch,var(--a63-category-yellow)_50%,var(--a63-paper))] to-[color-mix(in_oklch,var(--a63-category-yellow)_65%,var(--a63-paper))]'
)
