import { type MotionValue, motion } from 'motion/react'
import type { ButtonHTMLAttributes, ReactNode, RefObject } from 'react'
import { cn } from '../../../../core/cn'
import { LAUNCHER_ITEM_BUTTON_CLASS, LAUNCHER_ITEM_TAP } from '../config'

interface LauncherItemButtonProps {
  'aria-label'?: string
  'aria-pressed'?: boolean
  buttonRef: RefObject<HTMLButtonElement | null>
  children: ReactNode
  className?: string
  disableMotion: boolean
  fixedSize: number
  isHoveredMotion: MotionValue<number>
  motionSize: MotionValue<number>
  onClick?: ButtonHTMLAttributes<HTMLButtonElement>['onClick']
  onInteractionStart?: () => void
  onPointerDown?: ButtonHTMLAttributes<HTMLButtonElement>['onPointerDown']
  tabIndex?: number
  'data-active'?: string
  'data-app-center-variant'?: string
  'data-focused'?: string
  'data-launch-origin-app-id'?: string
  'data-launch-origin-source'?: string
  'data-launcher-item-grouping'?: string
  'data-launcher-variant'?: string
  'data-minimized'?: string
  'data-pinned'?: string
  'data-running'?: string
  'data-slot'?: string
}

export function LauncherItemButton({
  buttonRef,
  children,
  className,
  disableMotion,
  fixedSize,
  isHoveredMotion,
  motionSize,
  onInteractionStart,
  onPointerDown,
  onClick,
  tabIndex,
  'aria-label': ariaLabel,
  'aria-pressed': ariaPressed,
  'data-active': dataActive,
  'data-app-center-variant': dataAppCenterVariant,
  'data-focused': dataFocused,
  'data-launch-origin-app-id': dataLaunchOriginAppId,
  'data-launch-origin-source': dataLaunchOriginSource,
  'data-launcher-item-grouping': dataLauncherItemGrouping,
  'data-launcher-variant': dataLauncherVariant,
  'data-minimized': dataMinimized,
  'data-pinned': dataPinned,
  'data-running': dataRunning,
  'data-slot': dataSlot,
}: LauncherItemButtonProps) {
  const handleInteractionStart = () => {
    onInteractionStart?.()
    isHoveredMotion.set(1)
  }

  const sharedProps = {
    'aria-label': ariaLabel,
    'aria-pressed': ariaPressed,
    className: cn(LAUNCHER_ITEM_BUTTON_CLASS, className),
    'data-active': dataActive,
    'data-app-center-variant': dataAppCenterVariant,
    'data-focused': dataFocused,
    'data-launch-origin-app-id': dataLaunchOriginAppId,
    'data-launch-origin-source': dataLaunchOriginSource,
    'data-launcher-item-grouping': dataLauncherItemGrouping,
    'data-launcher-variant': dataLauncherVariant,
    'data-minimized': dataMinimized,
    'data-pinned': dataPinned,
    'data-running': dataRunning,
    'data-slot': dataSlot,
    onClick,
    onPointerDown,
    ref: buttonRef,
    tabIndex,
    type: 'button' as const,
  }

  if (disableMotion) {
    return (
      <button {...sharedProps} style={{ width: fixedSize, height: fixedSize }}>
        {children}
      </button>
    )
  }

  return (
    <motion.button
      {...sharedProps}
      onBlur={() => isHoveredMotion.set(0)}
      onFocus={handleInteractionStart}
      onHoverEnd={() => isHoveredMotion.set(0)}
      onHoverStart={handleInteractionStart}
      style={{ width: motionSize, height: motionSize }}
      whileTap={LAUNCHER_ITEM_TAP}
    >
      {children}
    </motion.button>
  )
}
