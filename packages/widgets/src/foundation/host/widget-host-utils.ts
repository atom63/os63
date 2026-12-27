/** Desktop host chrome is interactive only when not dragging and not an overlay clone. */
export function shouldShowWidgetHostDesktopOptions(options: {
  isDragging?: boolean
  isOverlay?: boolean
}): boolean {
  return !options.isOverlay && !options.isDragging
}

/** Desktop drag handle stays mounted during drag but hides while the source shell is shown. */
export function shouldShowWidgetHostDesktopDragHandle(options: { isOverlay?: boolean }): boolean {
  return !options.isOverlay
}

export function getWidgetHostDesktopDragHandleVisible(options: {
  isDragging?: boolean
  isHovered?: boolean
  isMenuOpen?: boolean
  isFocusWithin?: boolean
}): boolean {
  if (options.isDragging) {
    return false
  }
  return Boolean(options.isHovered || options.isMenuOpen || options.isFocusWithin)
}

/** Catalog tiles use the same desktop drag shell while dragging. */
export function getWidgetHostCatalogDragHandleVisible(isDragging: boolean): boolean | undefined {
  return isDragging ? false : undefined
}
