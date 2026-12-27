'use client'

import { memo, useEffect, useState, useSyncExternalStore } from 'react'
import {
  DESKTOP_GRID,
  getGridOffsetX,
  getMaxGridColumns,
  getMaxGridRows,
} from '../../core/constants/desktop-grid'
import { useWindowConstraintArea } from '../../windowing/core/hooks/use-window-constraint-area'

/** Subscribe to `.debug-mode` class on <body> via MutationObserver */
function subscribeToDebugMode(callback: () => void) {
  const observer = new MutationObserver(callback)
  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['class'],
  })
  return () => observer.disconnect()
}

function getDebugModeSnapshot() {
  return document.body.classList.contains('debug-mode')
}

/**
 * Desktop Grid Debug Overlay
 * Shows grid cells with coordinates when debug mode is enabled
 * Toggle with Ctrl+Shift+D
 */
export const DesktopGridDebug = memo(() => {
  const enabled = useSyncExternalStore(subscribeToDebugMode, getDebugModeSnapshot)
  const { insets } = useWindowConstraintArea()
  const [gridInfo, setGridInfo] = useState({
    columns: 0,
    rows: 0,
    offsetX: 0,
  })

  // Update grid info on mount and resize
  useEffect(() => {
    const updateGridInfo = () => {
      setGridInfo({
        columns: getMaxGridColumns(),
        rows: getMaxGridRows(),
        offsetX: getGridOffsetX(),
      })
    }

    updateGridInfo()
    window.addEventListener('resize', updateGridInfo)
    return () => window.removeEventListener('resize', updateGridInfo)
  }, [])

  if (!enabled) {
    return null
  }

  const { columns, rows, offsetX } = gridInfo
  const cellSize = DESKTOP_GRID.CELL_SIZE
  const gap = DESKTOP_GRID.GAP

  // Generate grid cells
  const cells: { x: number; y: number }[] = []
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      cells.push({ x, y })
    }
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[var(--z-layer-overlay)]"
      style={{
        top: insets.topInset + DESKTOP_GRID.MIN_PADDING,
        bottom: insets.bottomInset + DESKTOP_GRID.MIN_PADDING,
        left: offsetX,
        right: offsetX,
      }}
    >
      {/* Grid info badge */}
      <div className="absolute -top-6 left-0 flex gap-2 font-mono text-[10px]">
        <span className="bg-category-blue/90 text-on-media-foreground rounded px-1.5 py-0.5">
          Grid: {columns}×{rows}
        </span>
        <span className="bg-category-purple/90 text-on-media-foreground rounded px-1.5 py-0.5">
          Cell: {cellSize}px
        </span>
        <span className="bg-category-green/90 text-on-media-foreground rounded px-1.5 py-0.5">
          Gap: {gap}px
        </span>
        <span className="bg-category-orange/90 text-on-media-foreground rounded px-1.5 py-0.5">
          Offset: {Math.round(offsetX)}px
        </span>
      </div>

      {/* Grid cells */}
      <div
        className="relative"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
          gap: `${gap}px`,
        }}
      >
        {cells.map(({ x, y }) => (
          <div
            className="border-category-cyan/50 bg-category-cyan/10 flex items-center justify-center rounded-lg border-2 border-dashed"
            key={`${x}-${y}`}
            style={{
              width: cellSize,
              height: cellSize,
            }}
          >
            <span className="text-category-cyan bg-on-media-surface-strong rounded px-1.5 py-0.5 font-mono text-[10px] font-bold">
              {x},{y}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
})

DesktopGridDebug.displayName = 'DesktopGridDebug'
