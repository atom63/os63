import type { WidgetSize } from '@atom63/ui-react/widgets'
import type { WidgetId } from '../widget-catalog'
import { block, circle, eyebrow, pill, text, type SkeletonShape } from './shapes'

type SizedLayouts = Record<WidgetSize, SkeletonShape[]>

/** The conditions at the end of the first line: an icon, then two lines under it. */
const conditions = [circle(473, 23, 27), text(420, 62, 80, 12), text(406, 87, 94, 12)]

/** Six hours in a row: the hour, its icon and its temperature. */
const hours = (top: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const x = 23 + i * 89
    return [text(x, top + 4, 33, 11), circle(x + 3, top + 27, 27), text(x + 3, top + 66, 27, 11)]
  }).flat()

/** Five days, one under the other: the day, its icon, the low and the high. */
const days = (top: number) =>
  Array.from({ length: 5 }, (_, i) => {
    const y = top + i * 49.75
    return [text(23, y + 4, 34, 12), circle(103, y - 2, 27), text(418, y + 4, 82, 12)]
  }).flat()

/** A dial with its city and what day and time it is there. */
const cityClock = (x: number, y: number, dial: number, lines: number) => [
  circle(x, y, dial),
  ...Array.from({ length: lines }, (_, i) =>
    text(x + dial / 2 - 34, y + dial + 17 + i * 22.5, 68, 11)
  ),
]

/**
 * Each widget's loaded layout at every size it supports, reduced to its main
 * blocks. Measured from the loaded widgets in design px, from the outer edge.
 */
export const WIDGET_SKELETON_LAYOUTS: Partial<Record<WidgetId, SizedLayouts>> = {
  'local-time': {
    small: [circle(17, 17, 221)],
    medium: [23, 146, 269, 392].flatMap(x => cityClock(x, 35, 107, 3)),
    large: [30, 279].flatMap(y => [54, 303].flatMap(x => cityClock(x, y, 164, 2))),
  },
  'sticky-note': {
    small: [text(21, 30, 110, 13)],
    medium: [text(27, 34, 110, 13)],
    large: [text(27, 34, 110, 13)],
  },
  weather: {
    small: [
      text(17, 23, 92, 14),
      text(17, 52, 74, 40),
      circle(17, 155, 27),
      text(17, 193, 80, 12),
      text(17, 219, 94, 12),
    ],
    medium: [text(23, 29, 101, 15), text(23, 57, 68, 36), ...conditions, ...hours(150)],
    large: [
      text(23, 30, 111, 16),
      text(23, 66, 99, 52),
      ...conditions,
      ...hours(158),
      ...days(276),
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
