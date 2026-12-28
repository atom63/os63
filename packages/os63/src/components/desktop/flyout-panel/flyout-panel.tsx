import { ATOM63_FLYOUT_TRANSITION } from '@atom63/ui-react'
import { AnimatePresence, motion, type Transition } from 'motion/react'
import type React from 'react'
import { cn } from '../../../core/cn'

export type FlyoutPanelAnimation = 'fade' | 'slide'
export type FlyoutPanelDirection = 'bottom' | 'left' | 'right'
type FlyoutPanelHeightVariant = 'available' | 'content'
export type FlyoutPanelLayerMode = 'absolute' | 'fixed'
export type FlyoutPanelTaskbarPosition = 'bottom' | 'left' | 'right'
export type FlyoutPanelChromeInset = 'launcher-bottom' | 'menu-bar-top' | 'none'
type FlyoutPanelDataAttributes = Record<`data-${string}`, string | undefined>

const FLYOUT_PANEL_SURFACE_CLASS =
  'overflow-hidden rounded-lg bg-popover/90 text-popover-foreground shadow-elevation-4 border border-border/20 backdrop-blur-2xl backdrop-saturate-150'

const FLYOUT_PANEL_AVAILABLE_HEIGHT_CLASS = cn(
  'h-[calc(100vh-var(--os-launcher-height,3rem)-1.5rem)]',
  'supports-[height:100dvh]:h-[calc(100dvh-var(--os-launcher-height,3rem)-1.5rem)]'
)

const FLYOUT_PANEL_MENU_BAR_AVAILABLE_HEIGHT_CLASS = cn(
  'h-[calc(100vh-var(--os-menu-bar-height,30px)-var(--os-launcher-height,3rem)-1.5rem)]',
  'supports-[height:100dvh]:h-[calc(100dvh-var(--os-menu-bar-height,30px)-var(--os-launcher-height,3rem)-1.5rem)]'
)

function getAvailableHeightClass(chromeInset: FlyoutPanelChromeInset) {
  if (chromeInset === 'menu-bar-top') {
    return FLYOUT_PANEL_MENU_BAR_AVAILABLE_HEIGHT_CLASS
  }

  return FLYOUT_PANEL_AVAILABLE_HEIGHT_CLASS
}

export interface FlyoutPanelProps {
  animation?: FlyoutPanelAnimation
  ariaLabel: string
  backdropInert?: boolean
  backdropLabel?: string
  children: React.ReactNode
  chromeInset?: FlyoutPanelChromeInset
  className?: string
  contentClassName?: string
  contentDataAttributes?: FlyoutPanelDataAttributes
  contentSlot?: string
  direction?: FlyoutPanelDirection
  edgeGap?: string
  floating?: boolean
  heightVariant?: FlyoutPanelHeightVariant
  layerClassName?: string
  layerMode?: FlyoutPanelLayerMode
  onClose: () => void
  open: boolean
  taskbarPosition?: FlyoutPanelTaskbarPosition
  transition?: Transition
  zLayer?: string
}

const DEFAULT_TRANSITION = ATOM63_FLYOUT_TRANSITION satisfies Transition

function getEffectiveDirection(
  direction: FlyoutPanelDirection,
  taskbarPosition: FlyoutPanelTaskbarPosition
) {
  if (direction !== 'bottom') {
    return direction
  }

  if (taskbarPosition === 'left' || taskbarPosition === 'right') {
    return taskbarPosition
  }

  return direction
}

function getSlideOffset(direction: FlyoutPanelDirection, edgeGap: string) {
  switch (direction) {
    case 'left':
      return { x: `calc(-100% - ${edgeGap})`, y: '0%' }
    case 'right':
      return { x: `calc(100% + ${edgeGap})`, y: '0%' }
    case 'bottom':
      return { x: '0%', y: `calc(100% + ${edgeGap})` }
  }
}

function getMotionState(
  animation: FlyoutPanelAnimation,
  direction: FlyoutPanelDirection,
  edgeGap: string
) {
  if (animation === 'fade') {
    return {
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      initial: { opacity: 0 },
    }
  }

  const offset = getSlideOffset(direction, edgeGap)

  return {
    animate: { opacity: 1, x: '0%', y: '0%' },
    exit: { ...offset, opacity: 1 },
    initial: offset,
  }
}

export function FlyoutPanel({
  animation = 'slide',
  ariaLabel,
  backdropInert = false,
  backdropLabel = 'Close panel',
  children,
  chromeInset = 'launcher-bottom',
  className,
  contentClassName,
  contentDataAttributes,
  contentSlot = 'os-flyout-panel',
  direction = 'bottom',
  edgeGap = '3.5rem',
  floating = false,
  heightVariant = 'content',
  layerClassName,
  layerMode = 'fixed',
  onClose,
  open,
  taskbarPosition = 'bottom',
  transition = DEFAULT_TRANSITION,
  zLayer = '--z-layer-flyout',
}: FlyoutPanelProps) {
  const effectiveDirection = getEffectiveDirection(direction, taskbarPosition)
  // The pieces of a floating panel fade by themselves, with variants of these names.
  const motionState =
    floating && animation === 'fade'
      ? { animate: 'shown', exit: 'hidden', initial: 'hidden' }
      : getMotionState(animation, effectiveDirection, edgeGap)

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={cn(
            'pointer-events-none inset-0 flex',
            layerMode === 'fixed' ? 'fixed' : 'absolute',
            layerClassName
          )}
          data-flyout-animation={animation}
          data-flyout-direction={effectiveDirection}
          data-flyout-floating={floating ? '' : undefined}
          data-slot="os-flyout-panel-layer"
          style={{ zIndex: `var(${zLayer}, 400)` }}
        >
          <button
            aria-label={backdropLabel}
            className={cn(
              'pointer-events-auto absolute inset-0 cursor-default',
              chromeInset === 'launcher-bottom' &&
                taskbarPosition === 'bottom' &&
                'bottom-[var(--os-launcher-height,3rem)]',
              chromeInset === 'launcher-bottom' &&
                taskbarPosition === 'left' &&
                'left-[var(--os-launcher-height,3rem)]',
              chromeInset === 'launcher-bottom' &&
                taskbarPosition === 'right' &&
                'right-[var(--os-launcher-height,3rem)]',
              chromeInset === 'menu-bar-top' && 'top-[var(--os-menu-bar-height,30px)]',
              chromeInset === 'menu-bar-top' && 'bottom-[var(--os-launcher-height,3rem)]',
              backdropInert && 'pointer-events-none'
            )}
            data-slot="os-flyout-panel-backdrop"
            onClick={onClose}
            type="button"
          />
          <motion.section
            animate={motionState.animate}
            aria-label={ariaLabel}
            className={cn(
              'pointer-events-auto relative',
              heightVariant === 'available' && getAvailableHeightClass(chromeInset),
              floating
                ? cn('p-3', contentClassName)
                : cn(FLYOUT_PANEL_SURFACE_CLASS, contentClassName)
            )}
            {...contentDataAttributes}
            data-slot={contentSlot}
            exit={motionState.exit}
            initial={motionState.initial}
            role="region"
            transition={transition}
          >
            <div className={className} data-slot="os-flyout-panel-content">
              {children}
            </div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
