import type { WidgetSize } from '../../../core/desktop-item-types'

export const WIDGET_SIZE_LABELS: Record<WidgetSize, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
}

/** Each size in a column of a given width, close to its shape on the desktop. */
export const WIDGET_COLUMN_CLASS: Record<WidgetSize, string> = {
  small: 'aspect-square w-[calc(50%-0.25rem)]',
  medium: 'aspect-[2.04] w-full',
  large: 'aspect-square w-full',
}
