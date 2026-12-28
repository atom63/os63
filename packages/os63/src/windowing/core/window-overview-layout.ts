import type { Position, Size } from './types'

export interface OverviewWindow {
  id: string
  position: Position
  size: Size
}

/** Where a window stands in the overview, in the coordinates of the window stage. */
export interface OverviewPlacement {
  height: number
  scale: number
  width: number
  x: number
  y: number
}

export interface OverviewSpacing {
  gap: number
  /** Kept free over or under each row, for the names. */
  labelHeight: number
  labelSide: 'top' | 'bottom'
  padding: number
}

/** A window never grows, and one alone still steps back from the desktop. */
const MAX_SCALE = 0.85

const centerX = (window: OverviewWindow) => window.position.x + window.size.width / 2
const centerY = (window: OverviewWindow) => window.position.y + window.size.height / 2
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const rowWidth = (row: OverviewWindow[]) => sum(row.map(window => window.size.width))
const rowHeight = (row: OverviewWindow[]) => Math.max(...row.map(window => window.size.height))

/** Fills rows of about the same width with the windows from the top of the desktop to the bottom. */
function splitIntoRows(windows: OverviewWindow[], rowCount: number): OverviewWindow[][] {
  const target = rowWidth(windows) / rowCount
  const rows: OverviewWindow[][] = [[]]
  windows.forEach((window, index) => {
    const row = rows[rows.length - 1] ?? []
    const isFull = row.length > 0 && rowWidth(row) + window.size.width / 2 > target
    const windowsLeft = windows.length - index
    const rowsLeft = rowCount - rows.length
    if (rowsLeft > 0 && row.length > 0 && (isFull || windowsLeft <= rowsLeft)) rows.push([window])
    else row.push(window)
  })
  return rows.map(row => [...row].sort((a, b) => centerX(a) - centerX(b)))
}

function getScale(rows: OverviewWindow[][], stage: Size, spacing: OverviewSpacing): number {
  const { gap, labelHeight, padding } = spacing
  const room = {
    height: stage.height - padding * 2 - gap * (rows.length - 1) - labelHeight * rows.length,
    width: stage.width - padding * 2,
  }
  const widthScales = rows.map(row => (room.width - gap * (row.length - 1)) / rowWidth(row))
  return Math.min(MAX_SCALE, room.height / sum(rows.map(rowHeight)), ...widthScales)
}

/**
 * Spreads the windows so that none covers another. All shrink by the same amount, so a small window
 * stays smaller than a large one, and each stays near the side of the desktop it was on.
 */
export function layoutWindowOverview(
  windows: OverviewWindow[],
  stage: Size,
  spacing: OverviewSpacing
): Map<string, OverviewPlacement> {
  const placements = new Map<string, OverviewPlacement>()
  if (windows.length === 0) return placements

  const fromTop = [...windows].sort((a, b) => centerY(a) - centerY(b) || centerX(a) - centerX(b))
  let rows = splitIntoRows(fromTop, 1)
  let scale = getScale(rows, stage, spacing)
  for (let count = 2; count <= windows.length; count++) {
    const candidate = splitIntoRows(fromTop, count)
    const candidateScale = getScale(candidate, stage, spacing)
    if (candidateScale > scale) {
      rows = candidate
      scale = candidateScale
    }
  }
  scale = Math.max(scale, 0.05)

  const { gap, labelHeight, labelSide } = spacing
  const totalHeight =
    sum(rows.map(rowHeight)) * scale + labelHeight * rows.length + gap * (rows.length - 1)
  let top = (stage.height - totalHeight) / 2
  for (const row of rows) {
    const height = rowHeight(row) * scale
    const middle = top + height / 2 + (labelSide === 'top' ? labelHeight : 0)
    let left = (stage.width - rowWidth(row) * scale - gap * (row.length - 1)) / 2
    for (const { id, size } of row) {
      const width = size.width * scale
      placements.set(id, {
        height: size.height * scale,
        scale,
        width,
        x: left,
        y: middle - (size.height * scale) / 2,
      })
      left += width + gap
    }
    top += height + labelHeight + gap
  }
  return placements
}

/** The translation that brings a window, scaled from its center, to its place. */
export function getOverviewTransform(window: Omit<OverviewWindow, 'id'>, place: OverviewPlacement) {
  return {
    scale: place.scale,
    x: place.x + place.width / 2 - (window.position.x + window.size.width / 2),
    y: place.y + place.height / 2 - (window.position.y + window.size.height / 2),
  }
}

const DIRECTIONS: Record<string, Position> = {
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
}

/** The nearest window in the direction of an arrow key. */
export function getNextOverviewWindowId(
  placements: Map<string, OverviewPlacement>,
  fromId: string,
  key: string
): string | undefined {
  const direction = DIRECTIONS[key]
  const from = placements.get(fromId)
  if (!direction || !from) return undefined

  let nearest: { distance: number; id: string } | undefined
  for (const [id, place] of placements) {
    const dx = place.x + place.width / 2 - (from.x + from.width / 2)
    const dy = place.y + place.height / 2 - (from.y + from.height / 2)
    const along = dx * direction.x + dy * direction.y
    const across = Math.abs(dx * direction.y) + Math.abs(dy * direction.x)
    if (id === fromId || along <= 1 || across > along * 2) continue
    const distance = along + across * 2
    if (!nearest || distance < nearest.distance) nearest = { distance, id }
  }
  return nearest?.id
}
