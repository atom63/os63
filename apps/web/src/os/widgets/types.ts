/**
 * Shared types for desktop widgets
 */

import type { WidgetSize } from '@/os/components/desktop/items/types'

/**
 * Common props passed to all widgets.
 *
 * Every widget is designed at all three grid footprints — 1×1, 2×1, 2×2 — so
 * the host always names one. There is no unsized, content-hugging context.
 */
export interface WidgetProps {
  size: WidgetSize
}
