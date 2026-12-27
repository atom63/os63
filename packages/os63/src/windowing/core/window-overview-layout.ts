export interface WindowOverviewGrid {
  cellHeight: number
  cellWidth: number
  cols: number
  gap: number
  padding: number
  rows: number
}

export interface WindowOverviewTransform {
  scale: number
  x: number
  y: number
}

export function calculateWindowOverviewGrid(
  windowCount: number,
  viewportWidth: number,
  viewportHeight: number,
  isMobile = false
): WindowOverviewGrid {
  const padding = isMobile ? 20 : 60
  const gap = isMobile ? 12 : 24

  if (windowCount <= 0) {
    return {
      cols: 1,
      rows: 1,
      cellWidth: 0,
      cellHeight: 0,
      padding,
      gap,
    }
  }

  let cols = 1
  if (windowCount === 1) {
    cols = 1
  } else if (isMobile) {
    cols = windowCount === 1 ? 1 : 2
  } else if (windowCount === 2) {
    cols = 2
  } else if (windowCount <= 4) {
    cols = 2
  } else if (windowCount <= 9) {
    cols = 3
  } else {
    cols = Math.ceil(Math.sqrt(windowCount))
  }

  const rows = Math.ceil(windowCount / cols)
  const labelSpace = isMobile ? 50 * rows : 60
  const availableWidth = viewportWidth - padding * 2 - gap * (cols - 1)
  const availableHeight = viewportHeight - padding * 2 - gap * (rows - 1) - labelSpace

  return {
    cols,
    rows,
    cellWidth: Math.max(80, Math.floor(availableWidth / cols)),
    cellHeight: Math.max(80, Math.floor(availableHeight / rows)),
    padding,
    gap,
  }
}

export function getWindowOverviewCellCenter(
  index: number,
  grid: WindowOverviewGrid,
  viewportWidth: number,
  viewportHeight: number,
  isMobile = false
): { x: number; y: number } {
  const col = index % grid.cols
  const row = Math.floor(index / grid.cols)
  const totalWidth = grid.cols * grid.cellWidth + (grid.cols - 1) * grid.gap
  const labelSpacePerRow = isMobile ? 50 : 0
  const totalHeight =
    grid.rows * grid.cellHeight + (grid.rows - 1) * grid.gap + grid.rows * labelSpacePerRow
  const startX = (viewportWidth - totalWidth) / 2
  const startY = isMobile
    ? Math.max(grid.padding, (viewportHeight - totalHeight) / 2)
    : (viewportHeight - totalHeight) / 2 - 20

  return {
    x: startX + col * (grid.cellWidth + grid.gap) + grid.cellWidth / 2,
    y: startY + row * (grid.cellHeight + grid.gap + labelSpacePerRow) + grid.cellHeight / 2,
  }
}

export function getWindowOverviewScale(
  windowWidth: number,
  windowHeight: number,
  cellWidth: number,
  cellHeight: number
): number {
  if (cellWidth <= 0 || cellHeight <= 0) {
    return 0.5
  }

  const scaleX = (cellWidth * 0.85) / windowWidth
  const scaleY = (cellHeight * 0.85) / windowHeight
  return Math.min(scaleX, scaleY, 0.8)
}

export function getWindowOverviewTransform({
  index,
  grid,
  viewportHeight,
  viewportWidth,
  windowHeight,
  windowWidth,
  windowX,
  windowY,
  isMobile,
}: {
  grid: WindowOverviewGrid
  index: number
  isMobile?: boolean
  viewportHeight: number
  viewportWidth: number
  windowHeight: number
  windowWidth: number
  windowX: number
  windowY: number
}): WindowOverviewTransform {
  const center = getWindowOverviewCellCenter(index, grid, viewportWidth, viewportHeight, isMobile)
  const scale = getWindowOverviewScale(windowWidth, windowHeight, grid.cellWidth, grid.cellHeight)

  return {
    x: center.x - (windowX + windowWidth / 2),
    y: center.y - (windowY + windowHeight / 2),
    scale,
  }
}
