import type { WidgetSize } from '@atom63/ui-react/widgets'
import type { WidgetId } from '../widget-catalog'
import { block, circle, eyebrow, pill, text, type SkeletonShape } from './shapes'

type SizedLayouts = Record<WidgetSize, SkeletonShape[]>

/** Five forecast rows: day, icon, high and low. `x` is where the day sits. */
const forecast = (x: number, top: number, step: number) =>
  Array.from({ length: 5 }, (_, i) => {
    const y = top + i * step
    return [text(x, y + 12, 38, 11), circle(x + 52, y, 33), text(443, y + 11, 54, 11)]
  }).flat()

/**
 * Each widget's loaded layout at every size it supports, reduced to its main
 * blocks. Measured from the loaded widgets in design px, from the outer edge.
 */
export const WIDGET_SKELETON_LAYOUTS: Partial<Record<WidgetId, SizedLayouts>> = {
  'local-time': {
    small: [circle(46, 33, 164), text(88, 211, 80, 11)],
    medium: [
      eyebrow(84, 27, 31),
      pill(390, 22, 111, 24),
      text(27, 169, 37, 16),
      text(27, 200, 37, 12),
      block(86, 155, 93, 68, 8),
      block(209, 155, 93, 68, 8),
      block(332, 155, 93, 68, 8),
    ],
    large: [
      eyebrow(84, 27, 34),
      pill(387, 25, 109, 27),
      circle(160, 137, 204),
      text(112, 380, 37, 17),
      text(112, 412, 37, 12),
      block(171, 380, 60, 40, 8),
      block(262, 380, 60, 40, 8),
      block(352, 380, 60, 40, 8),
    ],
  },
  'sticky-note': {
    small: [text(21, 30, 110, 13)],
    medium: [text(27, 34, 110, 13)],
    large: [text(27, 34, 110, 13)],
  },
  weather: {
    small: [
      text(21, 28, 140, 15),
      text(21, 95, 90, 40),
      text(21, 188, 80, 12),
      text(21, 215, 92, 12),
      circle(180, 180, 54),
    ],
    medium: [
      text(27, 37, 140, 16),
      text(27, 102, 87, 32),
      text(27, 184, 80, 12),
      text(27, 211, 92, 12),
      circle(185, 174, 54),
      ...forecast(284, 25, 43.5),
    ],
    large: [
      text(27, 38, 140, 17),
      text(27, 105, 120, 47),
      text(27, 201, 80, 12),
      text(27, 227, 92, 12),
      circle(442, 190, 54),
      ...forecast(27, 284, 43.75),
    ],
  },
}

/** A card with a label and a body, for a widget added before its layout is measured. */
const FALLBACK: SizedLayouts = {
  small: [eyebrow(96), text(21, 99, 170, 15), text(21, 124, 130, 12), pill(21, 196, 213)],
  medium: [eyebrow(120, 27, 31), block(27, 66, 470, 163, 12)],
  large: [eyebrow(120, 27, 34), block(27, 76, 470, 421, 12)],
}

export function getWidgetSkeletonShapes(widgetId: WidgetId, size: WidgetSize): SkeletonShape[] {
  return WIDGET_SKELETON_LAYOUTS[widgetId]?.[size] ?? FALLBACK[size]
}
