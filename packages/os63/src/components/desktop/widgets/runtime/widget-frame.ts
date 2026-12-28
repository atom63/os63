import { DESKTOP_GRID } from '../../../../core/constants/desktop-grid'
import {
  DESKTOP_CELLS_PER_WIDGET_UNIT,
  getWidgetGridSize,
  type WidgetSize,
} from '../../../../core/desktop-item-types'

const cells = (count: number) => count * DESKTOP_GRID.CELL_SIZE + (count - 1) * DESKTOP_GRID.GAP

/** One widget unit on the desktop in px, the cell `--widget-u` divides by. */
export const WIDGET_UNIT_PX = cells(DESKTOP_CELLS_PER_WIDGET_UNIT)

/** What a widget measures on the desktop, in px. */
export function getWidgetFrame(size: WidgetSize) {
  const { height, width } = getWidgetGridSize(size)
  return { height: cells(height), width: cells(width) }
}
