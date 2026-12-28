/**
 * Desktop Item
 * Draggable wrapper for desktop icons and widgets using @dnd-kit
 */

import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { memo, useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { cn } from '../../../core/cn'
import { gridToPixel } from '../../../core/constants/desktop-grid'
import { useDesktopItemsStore } from '../../../stores/desktop-items-store'
import type { LaunchOriginRect } from '../../../windowing'
import { useWindowManager } from '../../../windowing'
import { AppIcon, StackIcon } from './icons'
import type { DesktopItem as DesktopItemType, WidgetSize } from './types'
import { isAppItem, isStackItem, isWidgetItem } from './types'
import { DesktopWidget } from './widgets'

interface DesktopItemProps {
  item: DesktopItemType
}

export const DesktopItem = memo(({ item }: DesktopItemProps) => {
  const reduceMotion = useReducedMotion()
  const launchApp = useWindowManager(state => state.launchApp)
  const focusWindow = useWindowManager(state => state.focusWindow)
  const selectedItemId = useDesktopItemsStore(state => state.selectedItemId)
  const selectItem = useDesktopItemsStore(state => state.selectItem)
  const clearSelection = useDesktopItemsStore(state => state.clearSelection)
  const removeItem = useDesktopItemsStore(state => state.removeItem)
  const resizeWidget = useDesktopItemsStore(state => state.resizeWidget)

  const isSelected = selectedItemId === item.id
  const isWidget = isWidgetItem(item)

  const { x: pixelX, y: pixelY } = gridToPixel(item.position.x, item.position.y)

  const { attributes, listeners, setActivatorNodeRef, setNodeRef, transform, isDragging } =
    useDraggable({
      id: item.id,
      data: { kind: 'instance', item },
    })

  const widgetMotionX = useMotionValue(pixelX)
  const widgetMotionY = useMotionValue(pixelY)
  const widgetDragOriginRef = useRef({ x: pixelX, y: pixelY })
  const widgetTargetRef = useRef({ x: pixelX, y: pixelY })
  const wasWidgetDraggingRef = useRef(false)
  widgetTargetRef.current = { x: pixelX, y: pixelY }

  useLayoutEffect(() => {
    if (!isWidget) return

    widgetMotionX.stop()
    widgetMotionY.stop()

    if (isDragging) {
      if (!wasWidgetDraggingRef.current) {
        widgetDragOriginRef.current = { x: pixelX, y: pixelY }
      }
      wasWidgetDraggingRef.current = true
      widgetMotionX.set(widgetDragOriginRef.current.x + (transform?.x ?? 0))
      widgetMotionY.set(widgetDragOriginRef.current.y + (transform?.y ?? 0))
      return
    }

    wasWidgetDraggingRef.current = false
    widgetDragOriginRef.current = { x: pixelX, y: pixelY }

    if (reduceMotion) {
      widgetMotionX.set(pixelX)
      widgetMotionY.set(pixelY)
      return
    }

    let xAnimation: ReturnType<typeof animate> | undefined
    let yAnimation: ReturnType<typeof animate> | undefined
    const frame = requestAnimationFrame(() => {
      const target = widgetTargetRef.current
      const transition = { type: 'spring' as const, stiffness: 520, damping: 38, mass: 0.65 }
      // Pointer velocity should not carry into grid settling. Retaining it can
      // fling the widget past the destination before the spring pulls it back.
      widgetMotionX.jump(widgetMotionX.get())
      widgetMotionY.jump(widgetMotionY.get())
      xAnimation = animate(widgetMotionX, target.x, transition)
      yAnimation = animate(widgetMotionY, target.y, transition)
    })

    return () => {
      cancelAnimationFrame(frame)
      xAnimation?.stop()
      yAnimation?.stop()
    }
  }, [
    isDragging,
    isWidget,
    pixelX,
    pixelY,
    reduceMotion,
    widgetMotionX,
    widgetMotionY,
    transform?.x,
    transform?.y,
  ])

  const style = useMemo(
    () => ({
      position: 'absolute' as const,
      left: pixelX,
      top: pixelY,
      ...(!isWidget && transform ? { transform: CSS.Translate.toString(transform) } : null),
      // Widget surfaces keep one stacking layer across rest and drag. Changing
      // their ancestor z-index at release can blank Chrome's backdrop-filter
      // compositor layer for a frame. Icons can still promote while dragging.
      zIndex:
        isWidget || isDragging
          ? 'var(--z-layer-header)'
          : isSelected
            ? 'var(--z-layer-base)'
            : 'var(--a63-layer-raised)',
      touchAction: 'none' as const,
    }),
    [pixelX, pixelY, transform, isDragging, isSelected, isWidget]
  )

  const handleSelect = useCallback(() => {
    selectItem(item.id)
  }, [selectItem, item.id])

  const handleOpen = useCallback(
    (launchOrigin?: LaunchOriginRect) => {
      if (isAppItem(item) || isStackItem(item)) {
        const window = launchApp(item.appId, {}, { launchOrigin })
        if (window) {
          requestAnimationFrame(() => {
            focusWindow(window.id)
          })
        }
      }
    },
    [item, launchApp, focusWindow]
  )

  const handleWidgetRemove = useCallback(() => {
    removeItem(item.id)
  }, [removeItem, item.id])

  const handleWidgetResize = useCallback(
    (sizeVariant: WidgetSize) => {
      const success = resizeWidget(item.id, sizeVariant)
      if (!success) {
        toast.error('Not enough space to resize widget')
      }
    },
    [resizeWidget, item.id]
  )

  return (
    <motion.div
      className={cn('pointer-events-auto select-none', isDragging && 'cursor-grabbing')}
      initial={false}
      ref={setNodeRef}
      style={isWidget ? { ...style, left: widgetMotionX, top: widgetMotionY } : style}
      {...(!isWidget && listeners)}
      {...(!isWidget && attributes)}
    >
      {isAppItem(item) && (
        <AppIcon
          appId={item.appId}
          isDragging={isDragging}
          isSelected={isSelected}
          onClick={handleSelect}
          onOpen={handleOpen}
        />
      )}

      {isStackItem(item) && (
        <StackIcon
          isDragging={isDragging}
          isSelected={isSelected}
          label={item.label}
          onClick={handleSelect}
          onOpen={handleOpen}
          thumbnails={item.thumbnails}
        />
      )}

      {isWidgetItem(item) && (
        <DesktopWidget
          dragAttributes={{
            'aria-describedby': attributes['aria-describedby'],
            'aria-roledescription': attributes['aria-roledescription'],
          }}
          dragListeners={listeners}
          dragRef={setActivatorNodeRef}
          isDragging={isDragging}
          onPress={clearSelection}
          onRemove={handleWidgetRemove}
          onResize={handleWidgetResize}
          sizeVariant={item.sizeVariant}
          widgetId={item.widgetId}
        />
      )}
    </motion.div>
  )
})
DesktopItem.displayName = 'DesktopItem'
