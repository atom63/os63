/**
 * Desktop Widget
 * Interactive widget wrapper for the desktop
 * Supports multi-cell sizing and lazy-loaded widget content
 */

import { Icons } from '@atom63/icons/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import {
  getWidgetHostDesktopDragHandleVisible,
  shouldShowWidgetHostDesktopDragHandle,
  shouldShowWidgetHostDesktopOptions,
  WidgetHostDragHandle,
  WidgetHostNotFound,
  WidgetHostOptionsButton,
} from '@os63/widgets/host'
import { widgetUnitStyle } from '@atom63/ui-react/widgets'
import { widgetHostSizeMotionTransition } from '@atom63/ui-react/widgets/runtime'
import type { DraggableAttributes } from '@dnd-kit/core'
import type { SyntheticListenerMap } from '@dnd-kit/core/dist/hooks/utilities'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { memo, useCallback, useState } from 'react'
import { cn } from '../../../../core/cn'
import { DESKTOP_GRID } from '../../../../core/constants/desktop-grid'
import { DESKTOP_CELLS_PER_WIDGET_UNIT } from '../../../../core/desktop-item-types'
import { getWidgetById } from '../../../../widgets/registry'
import { WidgetHostPreview } from '../../widgets/runtime/host-preview'
import type { WidgetSize } from '../types'
import { getWidgetGridSize } from '../types'

// ── Constants ────────────────────────────────────────────────────────────────

const SIZE_LABELS: Record<WidgetSize, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
}

// ── Constants ────────────────────────────────────────────────────────────────

// ── Main component ───────────────────────────────────────────────────────────

interface DesktopWidgetProps {
  dragAttributes?: DraggableAttributes
  dragListeners?: SyntheticListenerMap
  dragRef?: (element: HTMLElement | null) => void
  isDragging?: boolean
  /** DragOverlay clone — preserves the widget preview with elevated host chrome */
  isOverlay?: boolean
  isSelected: boolean
  onClick: () => void
  onClose?: () => void
  onResize?: (sizeVariant: WidgetSize) => void
  /** Slow down resize animation for demos and documentation */
  slowMotion?: boolean
  sizeVariant: WidgetSize
  widgetId: string
}

export function DesktopWidget({
  widgetId,
  sizeVariant,
  isSelected,
  isDragging = false,
  isOverlay = false,
  slowMotion = false,
  onClick,
  onClose,
  onResize,
  dragRef,
  dragListeners,
  dragAttributes,
}: DesktopWidgetProps) {
  const widgetDef = getWidgetById(widgetId)

  if (!widgetDef) {
    return <WidgetHostNotFound widgetId={widgetId} />
  }

  return (
    <DesktopWidgetContent
      dragAttributes={dragAttributes as Record<string, unknown> | undefined}
      dragListeners={dragListeners}
      dragRef={dragRef}
      isDragging={isDragging}
      isOverlay={isOverlay}
      isSelected={isSelected}
      onClick={onClick}
      onClose={onClose}
      onResize={onResize}
      slowMotion={slowMotion}
      sizeVariant={sizeVariant}
      widgetDef={widgetDef}
      widgetId={widgetId}
    />
  )
}

// ── Inner content (hooks live here) ──────────────────────────────────────────

function DesktopWidgetContent({
  widgetId,
  widgetDef,
  sizeVariant,
  isSelected,
  isDragging,
  isOverlay = false,
  slowMotion = false,
  onClick,
  onClose,
  onResize,
  dragRef,
  dragListeners,
  dragAttributes,
}: {
  widgetId: string
  widgetDef: NonNullable<ReturnType<typeof getWidgetById>>
  sizeVariant: WidgetSize
  isSelected: boolean
  isDragging: boolean
  isOverlay?: boolean
  slowMotion?: boolean
  onClick?: () => void
  onClose?: () => void
  onResize?: (size: WidgetSize) => void
  dragRef?: (element: HTMLElement | null) => void
  dragListeners?: Record<string, unknown>
  dragAttributes?: Record<string, unknown>
}) {
  const [isHovered, setIsHovered] = useState(false)
  const [isFocusWithin, setIsFocusWithin] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const reduceMotion = useReducedMotion()
  const sizeTransition = slowMotion
    ? {
        ...widgetHostSizeMotionTransition,
        duration: widgetHostSizeMotionTransition.duration * 3,
      }
    : widgetHostSizeMotionTransition

  /** One widget unit in px — the cell `--widget-u` divides by. */
  const unitCellPx =
    DESKTOP_CELLS_PER_WIDGET_UNIT * DESKTOP_GRID.CELL_SIZE +
    (DESKTOP_CELLS_PER_WIDGET_UNIT - 1) * DESKTOP_GRID.GAP

  const size = getWidgetGridSize(sizeVariant)
  const width = size.width * DESKTOP_GRID.CELL_SIZE + (size.width - 1) * DESKTOP_GRID.GAP
  const height = size.height * DESKTOP_GRID.CELL_SIZE + (size.height - 1) * DESKTOP_GRID.GAP

  const supportedSizes = widgetDef.supportedSizes
  const showSizeOptions = supportedSizes.length > 1
  const showDragHandle = shouldShowWidgetHostDesktopDragHandle({ isOverlay })
  const showOptions = shouldShowWidgetHostDesktopOptions({ isDragging, isOverlay })
  const dragHandleVisible = getWidgetHostDesktopDragHandleVisible({
    isDragging,
    isHovered,
    isMenuOpen,
    isFocusWithin,
  })
  const isLifted = isDragging || isOverlay

  const handleSizeChange = useCallback(
    (newSize: string) => {
      if (onResize && newSize !== sizeVariant) {
        onResize(newSize as WidgetSize)
      }
    },
    [onResize, sizeVariant]
  )

  return (
    <motion.div
      animate={{ width, height }}
      aria-label={`${widgetDef?.name ?? widgetId} widget`}
      className="group relative"
      initial={false}
      // Publishes `--widget-u` so widget bodies authored in design px (`gap-wu-6`)
      // render here too. The desktop cell is a known pixel width, so this uses
      // `widgetUnitStyle` rather than `widgetSizeStyle`: the latter derives its
      // cell from `100cqi` and would resolve against the viewport with no
      // `@container` ancestor, and its grid placement would fight this tile.
      style={widgetUnitStyle(unitCellPx)}
      onClick={e => {
        e.stopPropagation()
        onClick?.()
      }}
      onContextMenu={e => {
        e.preventDefault()
        e.stopPropagation()
        setIsMenuOpen(true)
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick?.()
        }
      }}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsFocusWithin(false)
        }
      }}
      onFocusCapture={() => setIsFocusWithin(true)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      ref={dragRef}
      role="button"
      tabIndex={0}
      transition={reduceMotion ? { duration: 0 } : sizeTransition}
    >
      {showDragHandle && (
        <WidgetHostDragHandle
          aria-label={`Drag ${widgetDef?.name ?? widgetId} widget`}
          className="z-sticky"
          onClick={event => event.stopPropagation()}
          visible={dragHandleVisible}
          {...dragListeners}
          {...dragAttributes}
        />
      )}

      {showOptions && (
        <WidgetContextMenu
          isMenuOpen={isMenuOpen}
          onClose={onClose}
          onSizeChange={handleSizeChange}
          setIsMenuOpen={setIsMenuOpen}
          showSizeOptions={showSizeOptions}
          sizeVariant={sizeVariant}
          supportedSizes={supportedSizes}
        />
      )}

      {/* Selection ring */}
      <AnimatePresence>
        {isSelected && (
          <motion.div
            animate={{ opacity: 1 }}
            className="ring-primary ring-offset-background pointer-events-none absolute inset-0 rounded-xl ring-2 ring-offset-2"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      {/* Keep this subtree stable so stateful widgets persist through pickup and drop. */}
      <div
        className={cn(
          'size-full',
          isLifted && '[border-radius:var(--a63-widget-radius)] [box-shadow:var(--a63-elevation-4)]'
        )}
        data-slot={
          isOverlay
            ? 'os-desktop-widget-drag-overlay'
            : isDragging
              ? 'os-desktop-widget-drag-active'
              : undefined
        }
      >
        <WidgetHostPreview size={sizeVariant} widgetDef={widgetDef} widgetId={widgetId} />
      </div>
    </motion.div>
  )
}

// ── Context menu (memoized to avoid re-renders during drag) ──────────────────

const WidgetContextMenu = memo(function WidgetContextMenu({
  isMenuOpen,
  setIsMenuOpen,
  showSizeOptions,
  supportedSizes,
  sizeVariant,
  onSizeChange,
  onClose,
}: {
  isMenuOpen: boolean
  setIsMenuOpen: (open: boolean) => void
  showSizeOptions: boolean
  supportedSizes: readonly WidgetSize[]
  sizeVariant: WidgetSize
  onSizeChange: (size: string) => void
  onClose?: () => void
}) {
  return (
    <DropdownMenu onOpenChange={setIsMenuOpen} open={isMenuOpen}>
      <DropdownMenuTrigger
        render={
          <WidgetHostOptionsButton
            active={isMenuOpen}
            aria-label="Widget options"
            className="z-sticky"
            onClick={e => e.stopPropagation()}
          />
        }
      />
      <DropdownMenuContent align="start" className="w-32">
        {showSizeOptions && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground text-xs">Size</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuRadioGroup onValueChange={onSizeChange} value={sizeVariant}>
              {supportedSizes.map(sizeKey => (
                <DropdownMenuRadioItem key={sizeKey} value={sizeKey}>
                  {SIZE_LABELS[sizeKey]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            {onClose && <DropdownMenuSeparator />}
          </>
        )}
        {onClose && (
          <DropdownMenuItem
            onClick={e => {
              e.stopPropagation()
              onClose()
            }}
            variant="destructive"
          >
            <Icons.trash2 aria-hidden className="size-4" />
            Remove
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
})
